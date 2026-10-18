"""Mamdani-style fuzzy inference with centroid defuzzification."""

from __future__ import annotations

from typing import Any

import numpy as np

from app.fuzzy.membership import triangular_membership, trapezoidal_membership
from app.fuzzy.rulebook import validate_rulebook
from app.utils.config import FEATURE_NAMES, LABEL_ORDER


class FuzzyInputError(ValueError):
    pass


def _mf_value(x: float, spec: dict) -> float:
    t = spec["type"]
    p = spec["params"]
    if t == "tri":
        return triangular_membership(x, p[0], p[1], p[2])
    if t == "trap":
        return trapezoidal_membership(x, p[0], p[1], p[2], p[3])
    raise FuzzyInputError(f"Unknown MF type: {t}")


def fuzzify(features: dict[str, float | None], rulebook: dict[str, Any]) -> dict[str, dict[str, float]]:
    mfs = rulebook["membershipFunctions"]
    out: dict[str, dict[str, float]] = {}
    for feat in FEATURE_NAMES:
        if feat not in features or features[feat] is None:
            raise FuzzyInputError(f"Missing feature: {feat}")
        val = float(features[feat])
        if not np.isfinite(val):
            raise FuzzyInputError(f"Invalid numeric value for {feat}")
        out[feat] = {term: _mf_value(val, mfs[feat][term]) for term in mfs[feat]}
    return out


def evaluate_rule(
    fuzzified: dict[str, dict[str, float]], rule: dict[str, Any]
) -> float:
    """AND aggregation via minimum over antecedent term memberships."""
    if not rule.get("enabled", True):
        return 0.0
    strengths = []
    for feat, term in rule.get("antecedents", {}).items():
        if term is None:
            continue
        strengths.append(fuzzified[feat][term])
    if not strengths:
        return 0.0
    return float(min(strengths))


def aggregate_rules(
    rule_activations: list[tuple[float, str]], rulebook: dict[str, Any]
) -> dict[str, float]:
    """Implication (min) already in activation; aggregate consequent MFs with max."""
    centroids = rulebook["classCentroids"]
    lo, hi = rulebook["outputDomain"]
    xs = np.linspace(lo, hi, 201)
    aggregated = np.zeros_like(xs)
    for strength, label in rule_activations:
        if strength <= 0:
            continue
        c = centroids[label]
        # Triangular output MF centered at class centroid
        width = 0.5
        for i, x in enumerate(xs):
            mu = max(0.0, 1.0 - abs(x - c) / width)
            aggregated[i] = max(aggregated[i], min(strength, mu))
    return {"xs": xs.tolist(), "mu": aggregated.tolist()}


def centroid_defuzzify(xs: list[float], mu: list[float]) -> float:
    x_arr = np.array(xs)
    mu_arr = np.array(mu)
    if mu_arr.sum() <= 1e-12:
        return float(x_arr[len(x_arr) // 2])
    return float(np.sum(x_arr * mu_arr) / np.sum(mu_arr))


def _crisp_to_label(value: float, rulebook: dict[str, Any]) -> str:
    centroids = rulebook["classCentroids"]
    best = min(LABEL_ORDER, key=lambda lab: abs(value - centroids[lab]))
    return best


def predict_fuzzy(
    features: dict[str, float | None], rulebook: dict[str, Any]
) -> dict[str, Any]:
    ok, issues = validate_rulebook(rulebook)
    if not ok:
        raise FuzzyInputError("; ".join(issues))
    fuzz = fuzzify(features, rulebook)
    activations: list[tuple[float, str]] = []
    fired: list[dict] = []
    for rule in rulebook["rules"]:
        act = evaluate_rule(fuzz, rule)
        if act > 0:
            activations.append((act, rule["consequent"]))
            fired.append({"id": rule["id"], "activation": act, "consequent": rule["consequent"]})
    agg = aggregate_rules(activations, rulebook)
    crisp = centroid_defuzzify(agg["xs"], agg["mu"])
    label = _crisp_to_label(crisp, rulebook)
    return {
        "prediction": label,
        "crispOutput": crisp,
        "firedRules": fired,
        "fuzzified": fuzz,
    }
