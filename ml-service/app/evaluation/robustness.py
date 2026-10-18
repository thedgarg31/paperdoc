"""Noise-based robustness stress tests (not clinical validation)."""

from __future__ import annotations

from typing import Any

import numpy as np

from app.fuzzy.inference import predict_fuzzy
from app.teacher.network import predict as nn_predict
from app.teacher.metrics import evaluate_model, high_risk_metrics
from app.utils.config import FEATURE_NAMES, LABEL_ORDER


def apply_noise(
    rows: list[dict[str, float]], sigma_fraction: float, seed: int = 42
) -> list[dict[str, float]]:
    rng = np.random.default_rng(seed)
    noisy = []
    for row in rows:
        nr = dict(row)
        for f in FEATURE_NAMES:
            val = float(row[f])
            scale = max(abs(val), 1.0) * sigma_fraction
            nr[f] = float(val + rng.normal(0, scale))
        noisy.append(nr)
    return noisy


def run_robustness(
    rows: list[dict[str, float]],
    y_true_idx: np.ndarray,
    X_scaled: np.ndarray,
    teacher_params: dict[str, np.ndarray],
    rulebook: dict[str, Any],
    sigma_fraction: float = 0.05,
    seed: int = 42,
) -> dict[str, Any]:
    teacher_clean = nn_predict(X_scaled, teacher_params)
    fuzzy_clean = []
    for r in rows:
        fuzzy_clean.append(LABEL_ORDER.index(predict_fuzzy(r, rulebook)["prediction"]))
    fuzzy_clean = np.array(fuzzy_clean)

    noisy_rows = apply_noise(rows, sigma_fraction, seed)
    teacher_noisy = nn_predict(X_scaled, teacher_params)  # same scaled X — feature noise in fuzzy only
    fuzzy_noisy = []
    for r in noisy_rows:
        fuzzy_noisy.append(LABEL_ORDER.index(predict_fuzzy(r, rulebook)["prediction"]))
    fuzzy_noisy = np.array(fuzzy_noisy)

    agree_clean = float(np.mean(teacher_clean == fuzzy_clean))
    agree_noisy = float(np.mean(teacher_noisy == fuzzy_noisy))
    return {
        "sigmaFraction": sigma_fraction,
        "teacherStudentAgreementClean": agree_clean,
        "teacherStudentAgreementNoisy": agree_noisy,
        "studentHighRiskRecallClean": high_risk_metrics(y_true_idx, fuzzy_clean)["highRiskRecall"],
        "studentHighRiskRecallNoisy": high_risk_metrics(y_true_idx, fuzzy_noisy)["highRiskRecall"],
        "studentMetricsClean": evaluate_model(y_true_idx, fuzzy_clean),
        "studentMetricsNoisy": evaluate_model(y_true_idx, fuzzy_noisy),
    }
