"""Encode/decode fuzzy rulebooks as fixed-length chromosomes."""

from __future__ import annotations

import copy
from typing import Any

import numpy as np

from app.evolution.constraints import TERM_ANCHORS, clip_to_bounds
from app.fuzzy.rulebook import default_rulebook_template
from app.utils.config import FEATURE_NAMES, LABEL_ORDER

N_RULES = 12
TERMS = ["low", "normal", "high"]
GENES_PER_MF = 3  # tri: a,b,c encoded as offsets


def _rule_antecedent_space() -> list[tuple[str, str | None]]:
    """Each rule has 2 antecedent slots: (feature, term|None)."""
    slots = []
    for _ in range(N_RULES):
        for _slot in range(2):
            slots.append(("feature", "term"))
    return slots


def chromosome_length() -> int:
    # MF params: 6 features * 3 terms * 3 genes
    mf_genes = len(FEATURE_NAMES) * len(TERMS) * GENES_PER_MF
    # rule: enabled, consequent index, 2*(feature idx, term idx)
    rule_genes = N_RULES * (1 + 1 + 2 * 2)
    return mf_genes + rule_genes


def encode_rulebook(rulebook: dict[str, Any]) -> np.ndarray:
    genes: list[float] = []
    for feat in FEATURE_NAMES:
        for term in TERMS:
            spec = rulebook["membershipFunctions"][feat][term]
            params = spec["params"]
            if spec["type"] == "tri":
                genes.extend([float(params[0]), float(params[1]), float(params[2])])
            else:
                genes.extend([float(params[0]), float(params[2]), float(params[3])])
    for rule in rulebook["rules"][:N_RULES]:
        genes.append(1.0 if rule.get("enabled", True) else 0.0)
        genes.append(float(LABEL_ORDER.index(rule["consequent"])))
        ants = list(rule.get("antecedents", {}).items())[:2]
        while len(ants) < 2:
            ants.append((FEATURE_NAMES[0], None))
        for feat, term in ants:
            genes.append(float(FEATURE_NAMES.index(feat)))
            genes.append(float(TERMS.index(term)) if term else -1.0)
    while len(genes) < chromosome_length():
        genes.append(0.0)
    return np.array(genes[: chromosome_length()], dtype=np.float64)


def repair_chromosome(chrom: np.ndarray) -> np.ndarray:
    c = chrom.copy()
    idx = 0
    for feat in FEATURE_NAMES:
        for term in TERMS:
            lo, hi = TERM_ANCHORS[feat][term]
            a, b, d = c[idx], c[idx + 1], c[idx + 2]
            a = clip_to_bounds(feat, float(a))
            b = clip_to_bounds(feat, float(b))
            d = clip_to_bounds(feat, float(d))
            if a > b:
                a, b = b, a
            if b > d:
                b = (b + d) / 2
            c[idx : idx + 3] = [a, b, max(d, b + 1e-3)]
            idx += 3
    for r in range(N_RULES):
        c[idx] = 1.0 if c[idx] >= 0.5 else 0.0
        idx += 1
        c[idx] = float(np.clip(round(c[idx]), 0, len(LABEL_ORDER) - 1))
        idx += 1
        for _ in range(2):
            c[idx] = float(np.clip(round(c[idx]), 0, len(FEATURE_NAMES) - 1))
            idx += 1
            term_g = c[idx]
            c[idx] = float(-1.0 if term_g < 0 else np.clip(round(term_g), 0, len(TERMS) - 1))
            idx += 1
    return c


def decode_chromosome(chrom: np.ndarray) -> dict[str, Any]:
    c = repair_chromosome(chrom)
    rb = default_rulebook_template()
    rb["rules"] = []
    idx = 0
    mfs: dict[str, dict] = {f: {} for f in FEATURE_NAMES}
    for feat in FEATURE_NAMES:
        for term in TERMS:
            a, b, d = c[idx], c[idx + 1], c[idx + 2]
            idx += 3
            if term == "normal":
                mfs[feat][term] = {"type": "trap", "params": [a, b, d - 0.1, d]}
            else:
                mfs[feat][term] = {"type": "tri", "params": [a, b, d]}
    rb["membershipFunctions"] = mfs
    for r in range(N_RULES):
        enabled = c[idx] >= 0.5
        idx += 1
        cons = LABEL_ORDER[int(c[idx])]
        idx += 1
        ant: dict[str, str | None] = {}
        for _ in range(2):
            fi = int(c[idx])
            idx += 1
            ti = int(c[idx])
            idx += 1
            if ti >= 0:
                ant[FEATURE_NAMES[fi]] = TERMS[ti]
        rb["rules"].append(
            {"id": f"G{r+1}", "enabled": bool(enabled), "antecedents": ant, "consequent": cons}
        )
    return rb


def initialize_population(size: int, seed: int = 42) -> np.ndarray:
    rng = np.random.default_rng(seed)
    base = encode_rulebook(default_rulebook_template())
    pop = np.tile(base, (size, 1))
    noise = rng.normal(0, 2.0, pop.shape)
    pop = pop + noise
    return np.array([repair_chromosome(pop[i]) for i in range(size)])
