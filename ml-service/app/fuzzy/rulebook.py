"""Rulebook schema, validation, and counting helpers."""

from __future__ import annotations

from typing import Any

from app.utils.config import FEATURE_NAMES, LABEL_ORDER


def validate_rulebook(rulebook: dict[str, Any]) -> tuple[bool, list[str]]:
    issues: list[str] = []
    if "membershipFunctions" not in rulebook:
        issues.append("Missing membershipFunctions")
    if "rules" not in rulebook:
        issues.append("Missing rules")
        return False, issues

    mfs = rulebook.get("membershipFunctions", {})
    for feat in FEATURE_NAMES:
        if feat not in mfs:
            issues.append(f"Missing MF for {feat}")

    for i, rule in enumerate(rulebook.get("rules", [])):
        if "consequent" not in rule:
            issues.append(f"Rule {i}: missing consequent")
        elif rule["consequent"] not in LABEL_ORDER:
            issues.append(f"Rule {i}: invalid consequent")
        if "antecedents" not in rule:
            issues.append(f"Rule {i}: missing antecedents")

    return len(issues) == 0, issues


def count_active_rules(rulebook: dict[str, Any]) -> int:
    return sum(1 for r in rulebook.get("rules", []) if r.get("enabled", True))


def count_rule_conditions(rulebook: dict[str, Any]) -> int:
    total = 0
    for r in rulebook.get("rules", []):
        if not r.get("enabled", True):
            continue
        ant = r.get("antecedents", {})
        total += sum(1 for v in ant.values() if v is not None)
    return total


def default_rulebook_template() -> dict[str, Any]:
    """Hand-crafted starter rulebook (provisional MF parameters)."""
    mfs: dict[str, dict[str, dict]] = {}
    bounds = {
        "Age": (10, 25, 35, 50),
        "SystolicBP": (90, 110, 130, 160),
        "DiastolicBP": (60, 75, 90, 110),
        "BS": (6, 8, 11, 15),
        "BodyTemp": (36.5, 37.0, 38.0, 39.5),
        "HeartRate": (60, 75, 90, 110),
    }
    for feat, (lo, mid_lo, mid_hi, hi) in bounds.items():
        mfs[feat] = {
            "low": {"type": "tri", "params": [lo, lo, mid_lo]},
            "normal": {"type": "trap", "params": [mid_lo, mid_lo, mid_hi, mid_hi]},
            "high": {"type": "tri", "params": [mid_hi, hi, hi + 5]},
        }

    rules = []
    rid = 1
    for cons in LABEL_ORDER:
        rules.append(
            {
                "id": f"R{rid}",
                "enabled": True,
                "antecedents": {"SystolicBP": "high", "HeartRate": "high"},
                "consequent": cons,
            }
        )
        rid += 1

    return {
        "version": 1,
        "outputDomain": [0.0, 2.0],
        "classCentroids": {"low risk": 0.0, "mid risk": 1.0, "high risk": 2.0},
        "membershipFunctions": mfs,
        "rules": rules,
    }
