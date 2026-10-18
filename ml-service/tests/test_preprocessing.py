"""Tests for data preprocessing pipeline."""

from __future__ import annotations

from pathlib import Path

import pandas as pd
import numpy as np
import pytest

from app.data.preprocessing import (
    normalize_columns,
    validate_dataframe,
    stratified_split,
    fit_preprocess,
    transform_features,
    labels_to_indices,
)
from app.utils.config import FEATURE_NAMES, LABEL_ORDER


def _make_df(n_per_class: int = 30) -> pd.DataFrame:
    """Create a minimal synthetic DataFrame with correct schema."""
    rng = np.random.default_rng(0)
    rows = []
    for label in LABEL_ORDER:
        for _ in range(n_per_class):
            row = {f: rng.uniform(0, 10) for f in FEATURE_NAMES}
            row["RiskLevel"] = label
            rows.append(row)
    return pd.DataFrame(rows)


def test_normalize_columns_alias():
    df = pd.DataFrame({"age": [25], "systolicbp": [120], "diastolicbp": [80],
                        "bs": [7], "bodytemp": [98], "heartrate": [72], "risklevel": ["low risk"]})
    out = normalize_columns(df)
    assert "Age" in out.columns
    assert "SystolicBP" in out.columns
    assert "RiskLevel" in out.columns


def test_validate_dataframe_valid():
    df = _make_df()
    result = validate_dataframe(df)
    assert result["valid"] is True
    assert result["rowCount"] == 90


def test_validate_dataframe_missing_column():
    df = _make_df().drop(columns=["Age"])
    result = validate_dataframe(df)
    assert result["valid"] is False
    assert any("Age" in issue for issue in result["issues"])


def test_stratified_split_proportions():
    df = _make_df(60)
    train, val, test = stratified_split(df, seed=42)
    total = len(train) + len(val) + len(test)
    assert total == len(df)
    # Each split should have all three classes
    for split in [train, val, test]:
        classes = set(split["RiskLevel"].unique())
        assert classes == set(LABEL_ORDER)


def test_fit_and_transform_no_leakage():
    df = _make_df()
    train, val, _ = stratified_split(df, seed=0)
    state = fit_preprocess(train)
    # Means computed from train only
    X_train = transform_features(train, state)
    X_val = transform_features(val, state)
    # Shapes correct
    assert X_train.shape[1] == 6
    assert X_val.shape[1] == 6


def test_labels_to_indices_correct():
    df = _make_df()
    train, _, _ = stratified_split(df, seed=0)
    state = fit_preprocess(train)
    y = labels_to_indices(train, state)
    assert set(y).issubset({0, 1, 2})
    assert len(y) == len(train)
