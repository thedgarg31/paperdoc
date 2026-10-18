# Fuzzy Inference Engine

**Owner:** Daksh Garg

## Purpose

The fuzzy inference engine converts crisp numeric measurements into a risk category using linguistically interpretable rules. It is the "student" whose rulebook we try to compress from the teacher's learned knowledge.

---

## Membership functions

### Triangular: `triangular_membership(x, a, b, c)`

```
       1 |    /\
         |   /  \
       0 |__/    \__
            a  b  c
```

- Returns 0 outside `(a, c)`.
- Returns 1 at `b`.
- Linear ramps between `a`→`b` and `b`→`c`.
- Requires `a ≤ b ≤ c`; raises `ValueError` otherwise.

### Trapezoidal: `trapezoidal_membership(x, a, b, c, d)`

```
       1 |   /‾‾‾\
         |  /     \
       0 |_/       \_
           a  b   c  d
```

- Returns 0 outside `(a, d)`.
- Returns 1 in the plateau `[b, c]`.
- Linear ramps on the shoulders.
- Requires `a ≤ b ≤ c ≤ d`.

---

## Linguistic terms

Each feature has three linguistic terms. The normal term uses a trapezoidal shape to express "certainly normal" over a range; low and high use triangles.

| Feature | low | normal | high |
|---------|-----|--------|------|
| Age | Young | Adult | Older |
| SystolicBP | Low | Normal | Elevated |
| DiastolicBP | Low | Normal | Elevated |
| BS (blood sugar, mmol/L) | Low | Normal | High |
| BodyTemp (°F) | Low | Normal | Febrile |
| HeartRate | Bradycardic | Normal | Tachycardic |

Default MF boundaries are provisional engineering estimates. The genetic algorithm is allowed to adjust them within the sanity constraints defined in `evolution/constraints.py`. These constraints are not clinically authoritative.

---

## Inference pipeline

```
1. Fuzzify:
   For each feature, compute membership in each linguistic term.
   → fuzzified[feature][term] = μ ∈ [0, 1]

2. Evaluate rules (AND antecedents, min aggregation):
   For each enabled rule:
     activation = min( fuzzified[feat][term] for (feat,term) in antecedents )

3. Implication (Mamdani, min):
   Output fuzzy set for each class centroid is clipped to the rule activation.

4. Aggregation (max):
   For each point in the output domain, take the max across all fired rules.

5. Centroid defuzzification:
   crisp = Σ( x_i · μ_i ) / Σ( μ_i )
   over 201 uniformly spaced points in [0, 2].

6. Class assignment:
   Map crisp output to nearest class centroid:
   { low risk: 0.0, mid risk: 1.0, high risk: 2.0 }
```

### Why centroid defuzzification?

Centroid (centre of mass) is the most commonly used and mathematically well-defined defuzzification method. It accounts for the shape of the entire aggregated fuzzy set, not just its peak. When multiple rules fire simultaneously, the centroid naturally integrates their contributions proportionally to their activation strengths. The exam question "what happens when two rules fire together" is answered by: both rules contribute clips to the output MF; the centroid shifts toward the class with higher combined activation area.

### No-rule-fires condition

If no rule fires (all activations are 0), the crisp output defaults to the midpoint of the output domain. The prediction defaults to `mid risk`. This is logged and flagged in disagreement analysis.

---

## Rule representation

```python
{
    "id": "R1",                        # stable identifier
    "enabled": True,                   # can be toggled by GA
    "antecedents": {
        "SystolicBP": "high",          # feature → term
        "HeartRate": "high"
    },
    "consequent": "high risk"          # one of: low risk, mid risk, high risk
}
```

Antecedents use AND (min) semantics. Each rule can have 1–6 antecedents (one per feature). The genetic algorithm typically uses 2 antecedents per rule to keep rules readable.

---

## Worked example

Input: `Age=32, SystolicBP=138, DiastolicBP=88, BS=9.5, BodyTemp=99, HeartRate=92`

**Step 1 — Fuzzify SystolicBP (simplified):**
```
low:    triangular_membership(138, 90, 90, 110) = 0.0
normal: trapezoidal_membership(138, 110, 110, 130, 130) = 0.0
high:   triangular_membership(138, 130, 160, 165) ≈ 0.26
```

**Step 2 — Evaluate rule `IF SystolicBP=high AND HeartRate=high THEN high risk`:**
```
HeartRate fuzzify: high → triangular_membership(92, 90, 110, 115) ≈ 0.10
activation = min(0.26, 0.10) = 0.10
```

**Step 3 — Aggregate and defuzzify:**
The output fuzzy set for `high risk` centroid (2.0) is clipped to 0.10. The centroid pulls toward 2.0, giving a crisp output > 1.5 → class = `high risk`.

---

## Functions

| Function | Purpose |
|----------|---------|
| `triangular_membership(x, a, b, c)` | Triangular MF |
| `trapezoidal_membership(x, a, b, c, d)` | Trapezoidal MF |
| `fuzzify(features, rulebook)` | Compute all term memberships |
| `evaluate_rule(fuzzified, rule)` | AND-activation for one rule |
| `aggregate_rules(activations, rulebook)` | Max aggregation over output domain |
| `centroid_defuzzify(xs, mu)` | Centre of mass of fuzzy set |
| `predict_fuzzy(features, rulebook)` | Full pipeline; returns prediction + fired rules |
| `validate_rulebook(rulebook)` | Checks required keys and valid consequents |
| `count_active_rules(rulebook)` | NSGA-II objective |
| `count_rule_conditions(rulebook)` | NSGA-II objective |
