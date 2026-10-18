"""Classification metrics for teacher and fuzzy student."""

from __future__ import annotations

import numpy as np


def confusion_matrix(y_true: np.ndarray, y_pred: np.ndarray, n_classes: int) -> np.ndarray:
    cm = np.zeros((n_classes, n_classes), dtype=int)
    for t, p in zip(y_true, y_pred):
        cm[int(t), int(p)] += 1
    return cm


def accuracy(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    return float(np.mean(y_true == y_pred))


def macro_precision_recall_f1(y_true: np.ndarray, y_pred: np.ndarray, n_classes: int) -> dict:
    cm = confusion_matrix(y_true, y_pred, n_classes)
    precisions, recalls, f1s = [], [], []
    for c in range(n_classes):
        tp = cm[c, c]
        fp = cm[:, c].sum() - tp
        fn = cm[c, :].sum() - tp
        p = tp / (tp + fp) if (tp + fp) else 0.0
        r = tp / (tp + fn) if (tp + fn) else 0.0
        f1 = 2 * p * r / (p + r) if (p + r) else 0.0
        precisions.append(p)
        recalls.append(r)
        f1s.append(f1)
    return {
        "macroPrecision": float(np.mean(precisions)),
        "macroRecall": float(np.mean(recalls)),
        "macroF1": float(np.mean(f1s)),
        "perClassRecall": recalls,
    }


def high_risk_metrics(y_true: np.ndarray, y_pred: np.ndarray, high_index: int = 2) -> dict:
    """High-risk class = index 2 (high risk)."""
    tp = int(np.sum((y_true == high_index) & (y_pred == high_index)))
    fn = int(np.sum((y_true == high_index) & (y_pred != high_index)))
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    return {"highRiskRecall": recall, "highRiskFalseNegatives": fn}


def evaluate_model(y_true: np.ndarray, y_pred: np.ndarray, n_classes: int = 3) -> dict:
    base = macro_precision_recall_f1(y_true, y_pred, n_classes)
    hr = high_risk_metrics(y_true, y_pred, high_index=2)
    cm = confusion_matrix(y_true, y_pred, n_classes)
    return {
        "accuracy": accuracy(y_true, y_pred),
        **base,
        **hr,
        "confusionMatrix": cm.tolist(),
    }
