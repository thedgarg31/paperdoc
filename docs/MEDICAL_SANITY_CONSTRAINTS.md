# Medical Sanity Constraints

**Owner:** Anant Arora

## Purpose

Without constraints, NSGA-II can evolve fuzzy membership functions that score well on teacher agreement but define linguistically absurd ranges — for example, classifying SystolicBP of 80 mmHg as "high" because that pattern happens to match the teacher on this particular training split.

The sanity constraints prevent this by enforcing per-feature, per-term anchor ranges that the membership function parameters must remain within.

---

## Important disclaimer

The bounds below are **provisional engineering constraints**, not clinically validated medical thresholds. They are based on general physiological plausibility ranges and common reference values.

They **require expert clinical review before any use outside this academic prototype**. They are documented as provisional and labeled as such in `ml-service/app/evolution/constraints.py`.

---

## Anchor ranges

Each entry specifies `(min_allowed_value, max_allowed_value)` for the MF parameters of each term.

| Feature | low term range | normal term range | high term range |
|---------|---------------|-----------------|----------------|
| Age (years) | (10, 22) | (20, 40) | (35, 55) |
| SystolicBP (mmHg) | (80, 105) | (100, 130) | (125, 180) |
| DiastolicBP (mmHg) | (45, 70) | (65, 90) | (85, 120) |
| BS (mmol/L) | (4, 7) | (6, 10) | (9, 20) |
| BodyTemp (°F) | (35.5, 36.8) | (36.5, 37.5) | (37.2, 40.0) |
| HeartRate (bpm) | (45, 70) | (65, 90) | (85, 130) |

These ranges allow meaningful overlap between terms (fuzzy sets naturally overlap) while preventing physiologically implausible extremes.

---

## How constraints are applied

In `repair_chromosome`:

1. Each MF parameter gene is clipped to the feature's overall physiological range (`FEATURE_BOUNDS`).
2. MF parameters are sorted to enforce `a ≤ b ≤ c`.
3. A minimum gap of `1e-3` between `b` and `c` prevents collapsed membership functions.

After repair, `decode_chromosome` produces a rulebook where every membership function has valid, physiologically bounded parameters.

---

## Limitations

- Ranges were derived from general reference ranges; they have not been validated against the specific dataset population.
- Overlap between anchor ranges (e.g., normal SystolicBP (100–130) and high (125–180)) is intentional: fuzzy membership functions are designed to overlap.
- The constraints do not enforce clinical rules such as "high BP is always above 140 mmHg" because the exact threshold varies by guideline, measurement method, and patient history.
- Any deployment beyond this prototype must have these ranges reviewed by a qualified health professional.
