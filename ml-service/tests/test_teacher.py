import numpy as np

from app.teacher.network import (
    initialize_parameters,
    forward_pass,
    backward_pass,
    update_parameters,
    train_model,
    save_model,
    load_model,
)
from pathlib import Path
import tempfile


def test_forward_shape():
    X = np.random.randn(8, 6)
    params = initialize_parameters(6, 4, 3, seed=0)
    probs, _ = forward_pass(X, params)
    assert probs.shape == (8, 3)
    assert np.allclose(probs.sum(axis=1), 1.0)


def test_loss_decreases_small_data():
    rng = np.random.default_rng(0)
    X = rng.normal(size=(40, 6))
    y = rng.integers(0, 3, size=40)
    params, hist = train_model(X, y, X, y, n_hidden=8, lr=0.1, epochs=50, seed=0)
    assert hist["train_loss"][-1] <= hist["train_loss"][0]


def test_save_load_roundtrip():
    params = initialize_parameters(6, 4, 3)
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "m.json"
        save_model(p, params, {"test": True})
        loaded, meta = load_model(p)
        assert meta["test"]
        for k in params:
            assert np.allclose(params[k], loaded[k])
