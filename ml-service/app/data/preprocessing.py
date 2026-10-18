"""Load, validate, and split maternal health risk data (fit on train only)."""

from __future__ import annotations

import json
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

from app.data.constants import FEATURE_ALIASES, FEATURE_BOUNDS
from app.utils.config import FEATURE_NAMES, LABEL_ORDER, LABEL_TO_INDEX


def normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
    """Map common column spellings to canonical names."""
    mapping = {}
    for col in df.columns:
        key = col.strip().lower()
        if key in FEATURE_ALIASES:
            mapping[col] = FEATURE_ALIASES[key]
        else:
            mapping[col] = col.strip()
    out = df.rename(columns=mapping)
    return out


def validate_dataframe(df: pd.DataFrame) -> dict[str, Any]:
    """Return summary and validation issues without mutating data."""
    issues: list[str] = []
    required = FEATURE_NAMES + ["RiskLevel"]
    for c in required:
        if c not in df.columns:
            issues.append(f"Missing column: {c}")

    label_counts: dict[str, int] = {}
    if "RiskLevel" in df.columns:
        labels = df["RiskLevel"].astype(str).str.strip().str.lower()
        for lab in LABEL_ORDER:
            label_counts[lab] = int((labels == lab).sum())
        unknown = labels[~labels.isin(LABEL_ORDER)]
        if len(unknown):
            issues.append(f"Unknown risk labels: {unknown.unique()[:5].tolist()}")

    missing = {}
    for c in FEATURE_NAMES:
        if c in df.columns:
            missing[c] = int(df[c].isna().sum())

    duplicates = int(df.duplicated().sum()) if len(df) else 0

    return {
        "rowCount": len(df),
        "labelCounts": label_counts,
        "missingByFeature": missing,
        "duplicateRows": duplicates,
        "issues": issues,
        "valid": len(issues) == 0,
    }


@dataclass
class PreprocessState:
    feature_means: list[float]
    feature_stds: list[float]
    label_mapping: dict[str, int]
    feature_names: list[str]
    split_seed: int

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, d: dict[str, Any]) -> "PreprocessState":
        return cls(**d)


def _clean_df(df: pd.DataFrame) -> pd.DataFrame:
    df = normalize_columns(df.copy())
    df["RiskLevel"] = df["RiskLevel"].astype(str).str.strip().str.lower()
    for c in FEATURE_NAMES:
        df[c] = pd.to_numeric(df[c], errors="coerce")
    df = df.dropna(subset=FEATURE_NAMES + ["RiskLevel"])
    df = df[df["RiskLevel"].isin(LABEL_ORDER)]
    return df.reset_index(drop=True)


def fit_preprocess(train_df: pd.DataFrame) -> PreprocessState:
    """Z-score normalization parameters from training split only."""
    train_df = _clean_df(train_df)
    means = train_df[FEATURE_NAMES].mean().tolist()
    stds = train_df[FEATURE_NAMES].std().replace(0, 1.0).tolist()
    return PreprocessState(
        feature_means=means,
        feature_stds=stds,
        label_mapping=LABEL_TO_INDEX.copy(),
        feature_names=FEATURE_NAMES.copy(),
        split_seed=0,
    )


def transform_features(df: pd.DataFrame, state: PreprocessState) -> np.ndarray:
    df = _clean_df(df)
    x = df[state.feature_names].to_numpy(dtype=np.float64)
    means = np.array(state.feature_means)
    stds = np.array(state.feature_stds)
    return (x - means) / stds


def labels_to_indices(df: pd.DataFrame, state: PreprocessState) -> np.ndarray:
    df = _clean_df(df)
    return df["RiskLevel"].map(state.label_mapping).to_numpy(dtype=np.int64)


def stratified_split(
    df: pd.DataFrame,
    train_ratio: float = 0.7,
    val_ratio: float = 0.15,
    seed: int = 42,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Stratified train/val/test split."""
    df = _clean_df(df)
    rng = np.random.default_rng(seed)
    train_parts, val_parts, test_parts = [], [], []
    for label in LABEL_ORDER:
        part = df[df["RiskLevel"] == label]
        idx = rng.permutation(len(part))
        part = part.iloc[idx].reset_index(drop=True)
        n = len(part)
        n_train = int(n * train_ratio)
        n_val = int(n * val_ratio)
        train_parts.append(part.iloc[:n_train])
        val_parts.append(part.iloc[n_train : n_train + n_val])
        test_parts.append(part.iloc[n_train + n_val :])
    train = pd.concat(train_parts, ignore_index=True)
    val = pd.concat(val_parts, ignore_index=True)
    test = pd.concat(test_parts, ignore_index=True)
    for frame in (train, val, test):
        frame[:] = frame.sample(frac=1, random_state=seed).reset_index(drop=True)
    return train, val, test


def save_splits(
    train: pd.DataFrame,
    val: pd.DataFrame,
    test: pd.DataFrame,
    state: PreprocessState,
    out_dir: Path,
) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    train.to_csv(out_dir / "train.csv", index=False)
    val.to_csv(out_dir / "val.csv", index=False)
    test.to_csv(out_dir / "test.csv", index=False)
    meta = state.to_dict()
    meta["split_seed"] = state.split_seed
    (out_dir / "preprocess.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")


def load_csv(path: Path) -> pd.DataFrame:
    return pd.read_csv(path)
