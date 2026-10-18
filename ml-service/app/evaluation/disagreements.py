"""Teacher vs fuzzy student disagreement analysis."""

from __future__ import annotations

from typing import Any

import numpy as np

from app.fuzzy.inference import predict_fuzzy
from app.teacher.network import predict_proba, predict as nn_predict
from app.utils.config import LABEL_ORDER


def find_disagreements(
    rows: list[dict[str, Any]],
    split_tags: list[str],
    X_scaled: np.ndarray,
    teacher_params: dict[str, np.ndarray],
    rulebook: dict[str, Any],
) -> list[dict[str, Any]]:
    teacher_idx = nn_predict(X_scaled, teacher_params)
    teacher_probs = predict_proba(X_scaled, teacher_params)
    out: list[dict] = []
    for i, feats in enumerate(rows):
        t_label = LABEL_ORDER[int(teacher_idx[i])]
        try:
            fuzzy = predict_fuzzy(feats, rulebook)
            s_label = fuzzy["prediction"]
            fired = fuzzy["firedRules"]
        except Exception as exc:
            s_label = "unknown"
            fired = []
            fuzzy = {"error": str(exc)}
        if s_label != t_label:
            out.append(
                {
                    "index": i,
                    "split": split_tags[i] if i < len(split_tags) else "unknown",
                    "features": feats,
                    "teacherPrediction": t_label,
                    "studentPrediction": s_label,
                    "teacherProbabilities": {
                        LABEL_ORDER[j]: float(teacher_probs[i, j]) for j in range(len(LABEL_ORDER))
                    },
                    "firedRules": fired,
                    "highRiskDisagreement": (t_label == "high risk") or (s_label == "high risk"),
                    "teacherHighMissedByStudent": t_label == "high risk" and s_label != "high risk",
                }
            )
    return out
