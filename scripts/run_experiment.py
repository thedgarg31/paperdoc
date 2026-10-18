#!/usr/bin/env python3
"""
Reproducible experiment runner for PaperDoc.

Runs teacher training across a set of configurations and records results.
Results are saved to experiments/results/teacher_experiment.json.

Usage:
    python scripts/run_experiment.py

Requires ML service dependencies:
    cd ml-service && pip install -r requirements.txt
    Set PYTHONPATH to ml-service/
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

# Allow running from repo root
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ml-service"))

import numpy as np
import pandas as pd

from app.data.preprocessing import (
    fit_preprocess,
    load_csv,
    stratified_split,
    transform_features,
    labels_to_indices,
)
from app.teacher.network import train_model, predict, save_model
from app.teacher.metrics import evaluate_model
from app.utils.config import ARTIFACTS_DIR, DATA_DIR, DEFAULT_SEED

CONFIGS = [
    {"hidden_size": 8,  "lr": 0.01, "epochs": 150, "label": "Config A"},
    {"hidden_size": 16, "lr": 0.05, "epochs": 150, "label": "Config B (default)"},
    {"hidden_size": 32, "lr": 0.10, "epochs": 150, "label": "Config C"},
]


def run():
    csv_path = DATA_DIR / "Maternal Health Risk Data Set.csv"
    if not csv_path.exists():
        csv_path = DATA_DIR / "fixtures" / "synthetic_maternal.csv"
        print(f"[warn] Using synthetic fixture. Results are not real experimental data.")
    print(f"Dataset: {csv_path}")

    df = load_csv(csv_path)
    train, val, test = stratified_split(df, seed=DEFAULT_SEED)
    state = fit_preprocess(train)
    X_train = transform_features(train, state)
    y_train = labels_to_indices(train, state)
    X_val = transform_features(val, state)
    y_val = labels_to_indices(val, state)
    X_test = transform_features(test, state)
    y_test = labels_to_indices(test, state)

    results = []
    for cfg in CONFIGS:
        print(f"\nRunning {cfg['label']}: hidden={cfg['hidden_size']}, lr={cfg['lr']}, epochs={cfg['epochs']}")
        params, history = train_model(
            X_train, y_train, X_val, y_val,
            n_hidden=cfg["hidden_size"],
            lr=cfg["lr"],
            epochs=cfg["epochs"],
            seed=DEFAULT_SEED,
        )
        y_pred = predict(X_test, params)
        metrics = evaluate_model(y_test, y_pred)
        print(f"  Accuracy: {metrics['accuracy']:.3f}  High-risk recall: {metrics['highRiskRecall']:.3f}")
        results.append({
            "config": cfg,
            "finalTrainLoss": history["train_loss"][-1],
            "finalValLoss": history["val_loss"][-1],
            "testMetrics": metrics,
        })

    out = Path(__file__).parent.parent / "experiments" / "results" / "teacher_experiment.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"\nResults saved to {out}")
    print("\nSummary:")
    for r in results:
        m = r["testMetrics"]
        print(f"  {r['config']['label']:25s} acc={m['accuracy']:.3f}  F1={m['macroF1']:.3f}  high-risk recall={m['highRiskRecall']:.3f}")


if __name__ == "__main__":
    run()
