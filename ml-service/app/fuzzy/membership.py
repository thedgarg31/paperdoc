"""Triangular and trapezoidal membership functions."""

from __future__ import annotations

import numpy as np


def triangular_membership(x: float, a: float, b: float, c: float) -> float:
    """Triangle (a,b,c) with peak at b."""
    if a > b or b > c:
        raise ValueError("Require a <= b <= c for triangular MF")
    if x <= a or x >= c:
        return 0.0
    if x == b:
        return 1.0
    if x < b:
        return float((x - a) / (b - a)) if b != a else 0.0
    return float((c - x) / (c - b)) if c != b else 0.0


def trapezoidal_membership(x: float, a: float, b: float, c: float, d: float) -> float:
    """Trapezoid (a,b,c,d)."""
    if not (a <= b <= c <= d):
        raise ValueError("Require a <= b <= c <= d for trapezoidal MF")
    if x <= a or x >= d:
        return 0.0
    if b <= x <= c:
        return 1.0
    if a < x < b:
        return float((x - a) / (b - a)) if b != a else 1.0
    return float((d - x) / (d - c)) if d != c else 1.0


def triangular_membership_array(x: np.ndarray, a: float, b: float, c: float) -> np.ndarray:
    return np.array([triangular_membership(float(v), a, b, c) for v in x])
