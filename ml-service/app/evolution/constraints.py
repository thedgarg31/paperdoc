"""Provisional engineering bounds for MF parameters during evolution."""

from __future__ import annotations

from app.data.constants import FEATURE_BOUNDS

# Per-feature term anchor ranges (not clinical thresholds).
TERM_ANCHORS = {
    "Age": {"low": (10, 22), "normal": (20, 40), "high": (35, 55)},
    "SystolicBP": {"low": (80, 105), "normal": (100, 130), "high": (125, 180)},
    "DiastolicBP": {"low": (45, 70), "normal": (65, 90), "high": (85, 120)},
    "BS": {"low": (4, 7), "normal": (6, 10), "high": (9, 20)},
    "BodyTemp": {"low": (35.5, 36.8), "normal": (36.5, 37.5), "high": (37.2, 40)},
    "HeartRate": {"low": (45, 70), "normal": (65, 90), "high": (85, 130)},
}


def clip_to_bounds(feature: str, value: float) -> float:
    lo, hi = FEATURE_BOUNDS[feature]
    return max(lo, min(hi, value))
