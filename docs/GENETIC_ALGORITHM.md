# Genetic Algorithm — Chromosome Encoding and Operators

**Owner:** Anant Arora

## Chromosome structure

Each individual in the population is a flat float64 NumPy array of fixed length.

### Layout

```
[  MF params (6 features × 3 terms × 3 genes)  |  Rule genes (N_RULES × 6 genes)  ]
```

#### MF gene block (54 genes total)

For each feature in `[Age, SystolicBP, DiastolicBP, BS, BodyTemp, HeartRate]`,
for each term in `[low, normal, high]`:

```
gene[i]   = a  (left foot or left shoulder)
gene[i+1] = b  (peak or left plateau edge)
gene[i+2] = c  (right foot or right shoulder)
```

- `low` → decoded as triangular MF `tri(a, b, c)`
- `normal` → decoded as trapezoidal MF `trap(a, b, c−0.1, c)`
- `high` → decoded as triangular MF `tri(a, b, c)`

#### Rule gene block (N_RULES × 6 genes)

For each rule slot (12 rules):

```
gene[0]  = enabled (≥0.5 → True)
gene[1]  = consequent index (rounded to 0..2 → low/mid/high risk)
gene[2]  = feature index for antecedent slot 0
gene[3]  = term index for antecedent slot 0 (−1 = inactive)
gene[4]  = feature index for antecedent slot 1
gene[5]  = term index for antecedent slot 1 (−1 = inactive)
```

Total chromosome length = 54 + 12 × 6 = **126 genes**.

---

## Encoding and decoding

`encode_rulebook(rulebook)` → flat float64 array.
`decode_chromosome(chrom)` → valid rulebook dict (calls `repair_chromosome` first).

Decoding always goes through repair, so a chromosome produced by crossover or mutation always decodes to a valid rulebook.

---

## Population initialisation

```
1. Encode the default hand-crafted rulebook template.
2. Tile it N times.
3. Add Gaussian noise N(0, 2.0) to every gene.
4. Repair every chromosome.
```

This seeds the population near a reasonable starting point while providing diversity.

---

## Repair strategy

`repair_chromosome` enforces:

1. **MF ordering**: if `a > b` swap; ensure `b ≤ c`; enforce `c ≥ b + 1e-3`.
2. **Feature bounds**: clip each MF parameter to the feature's physiological range.
3. **Rule discretisation**: round enabled, consequent, feature, and term gene values to the nearest valid integer.
4. **Term range**: term index is clamped to `[0, 2]` or set to `−1` (inactive) if negative.

Repair is called after every crossover and mutation. It runs before decoding is used for fitness evaluation.

---

## Fitness evaluation

```python
def evaluate_fitness(chrom, rows, teacher_labels, teacher_params, X_scaled):
    rb = decode_chromosome(chrom)
    fuzzy_preds = [predict_fuzzy(feat, rb)["prediction"] for feat in rows]
    teacher_str = [LABEL_ORDER[i] for i in predict(X_scaled, teacher_params)]
    agreement = mean(fuzzy_preds == teacher_str)
    return [1 - agreement, count_active_rules(rb), count_rule_conditions(rb)]
```

All three values are returned as a minimisation vector. The teacher labels used here are the teacher's **predictions** on the optimisation split, not the dataset ground-truth labels. This makes the algorithm a distillation process: it learns to imitate the teacher, not to independently predict risk.

---

## Reproducibility

Configuration fields stored with every run:

- `popSize`, `generations`, `crossoverProb`, `mutationProb`, `seed`
- `teacherArtifact` path
- `datasetPath`

Using the same seed and the same teacher artifact reproduces identical results.
