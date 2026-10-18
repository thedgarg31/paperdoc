"""Multiclass feedforward neural network implemented with NumPy only."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np


def initialize_parameters(
    n_input: int, n_hidden: int, n_output: int, seed: int = 42
) -> dict[str, np.ndarray]:
    """Xavier-style init for tanh hidden layer and linear output."""
    rng = np.random.default_rng(seed)
    w1 = rng.normal(0, np.sqrt(2.0 / n_input), (n_input, n_hidden))
    b1 = np.zeros((1, n_hidden))
    w2 = rng.normal(0, np.sqrt(2.0 / n_hidden), (n_hidden, n_output))
    b2 = np.zeros((1, n_output))
    return {"W1": w1, "b1": b1, "W2": w2, "b2": b2}


def _softmax(z: np.ndarray) -> np.ndarray:
    z = z - np.max(z, axis=1, keepdims=True)
    exp = np.exp(z)
    return exp / np.sum(exp, axis=1, keepdims=True)


def forward_pass(X: np.ndarray, params: dict[str, np.ndarray]) -> tuple[np.ndarray, dict]:
    z1 = X @ params["W1"] + params["b1"]
    a1 = np.tanh(z1)
    z2 = a1 @ params["W2"] + params["b2"]
    probs = _softmax(z2)
    cache = {"X": X, "z1": z1, "a1": a1, "z2": z2, "probs": probs}
    return probs, cache


def compute_loss(probs: np.ndarray, y: np.ndarray) -> float:
    n = y.shape[0]
    log_p = -np.log(probs[np.arange(n), y] + 1e-12)
    return float(np.mean(log_p))


def backward_pass(
    cache: dict[str, np.ndarray], y: np.ndarray, params: dict[str, np.ndarray]
) -> dict[str, np.ndarray]:
    n = y.shape[0]
    probs = cache["probs"]
    dz2 = probs.copy()
    dz2[np.arange(n), y] -= 1
    dz2 /= n
    dW2 = cache["a1"].T @ dz2
    db2 = np.sum(dz2, axis=0, keepdims=True)
    da1 = dz2 @ params["W2"].T
    dz1 = da1 * (1 - np.tanh(cache["z1"]) ** 2)
    dW1 = cache["X"].T @ dz1
    db1 = np.sum(dz1, axis=0, keepdims=True)
    return {"dW1": dW1, "db1": db1, "dW2": dW2, "db2": db2}


def update_parameters(
    params: dict[str, np.ndarray], grads: dict[str, np.ndarray], lr: float
) -> dict[str, np.ndarray]:
    return {
        "W1": params["W1"] - lr * grads["dW1"],
        "b1": params["b1"] - lr * grads["db1"],
        "W2": params["W2"] - lr * grads["dW2"],
        "b2": params["b2"] - lr * grads["db2"],
    }


def train_model(
    X_train: np.ndarray,
    y_train: np.ndarray,
    X_val: np.ndarray,
    y_val: np.ndarray,
    *,
    n_hidden: int = 16,
    lr: float = 0.05,
    epochs: int = 200,
    batch_size: int = 32,
    seed: int = 42,
) -> tuple[dict[str, np.ndarray], dict[str, list[float]]]:
    n_input = X_train.shape[1]
    n_output = int(np.max(y_train) + 1)
    params = initialize_parameters(n_input, n_hidden, n_output, seed)
    history: dict[str, list[float]] = {"train_loss": [], "val_loss": []}
    rng = np.random.default_rng(seed)
    for _ in range(epochs):
        idx = rng.permutation(len(X_train))
        for start in range(0, len(X_train), batch_size):
            batch_idx = idx[start : start + batch_size]
            xb, yb = X_train[batch_idx], y_train[batch_idx]
            probs, cache = forward_pass(xb, params)
            grads = backward_pass(cache, yb, params)
            params = update_parameters(params, grads, lr)
        train_probs, _ = forward_pass(X_train, params)
        val_probs, _ = forward_pass(X_val, params)
        history["train_loss"].append(compute_loss(train_probs, y_train))
        history["val_loss"].append(compute_loss(val_probs, y_val))
    return params, history


def predict_proba(X: np.ndarray, params: dict[str, np.ndarray]) -> np.ndarray:
    probs, _ = forward_pass(X, params)
    return probs


def predict(X: np.ndarray, params: dict[str, np.ndarray]) -> np.ndarray:
    return np.argmax(predict_proba(X, params), axis=1)


def save_model(path: Path, params: dict[str, np.ndarray], meta: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "meta": meta,
        "W1": params["W1"].tolist(),
        "b1": params["b1"].tolist(),
        "W2": params["W2"].tolist(),
        "b2": params["b2"].tolist(),
    }
    path.write_text(json.dumps(payload), encoding="utf-8")


def load_model(path: Path) -> tuple[dict[str, np.ndarray], dict[str, Any]]:
    data = json.loads(path.read_text(encoding="utf-8"))
    params = {
        "W1": np.array(data["W1"]),
        "b1": np.array(data["b1"]),
        "W2": np.array(data["W2"]),
        "b2": np.array(data["b2"]),
    }
    return params, data.get("meta", {})
