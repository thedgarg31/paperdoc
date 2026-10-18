import pytest

from app.fuzzy.membership import triangular_membership, trapezoidal_membership
from app.fuzzy.inference import predict_fuzzy, fuzzify
from app.fuzzy.rulebook import default_rulebook_template, validate_rulebook


def test_triangular_boundaries():
    assert triangular_membership(0, 0, 5, 10) == 0.0
    assert triangular_membership(5, 0, 5, 10) == 1.0
    assert triangular_membership(10, 0, 5, 10) == 0.0


def test_trapezoidal_plateau():
    assert trapezoidal_membership(5, 0, 2, 5, 8) == 1.0


def test_fuzzify_and_predict():
    rb = default_rulebook_template()
    ok, _ = validate_rulebook(rb)
    assert ok
    feats = {
        "Age": 30,
        "SystolicBP": 140,
        "DiastolicBP": 90,
        "BS": 10,
        "BodyTemp": 99,
        "HeartRate": 95,
    }
    out = predict_fuzzy(feats, rb)
    assert out["prediction"] in {"low risk", "mid risk", "high risk"}


def test_missing_feature_raises():
    rb = default_rulebook_template()
    with pytest.raises(Exception):
        predict_fuzzy({"Age": 30}, rb)
