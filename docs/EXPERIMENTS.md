# Experiments

**Owner:** Anant Arora (primary), all members for review

This document records actual experimental results. Do not add fabricated numbers. Placeholder rows are marked with `[TBD — run after placing real CSV]`.

---

## Teacher hyperparameter experiment

Dataset split seed: 42. Test set never used for configuration selection.

| Config | Hidden size | LR | Epochs | Train loss (final) | Val loss (final) | Test accuracy | High-risk recall |
|--------|------------|-----|--------|--------------------|-----------------|---------------|-----------------|
| A | 8 | 0.01 | 150 | [TBD] | [TBD] | [TBD] | [TBD] |
| B (default) | 16 | 0.05 | 150 | [TBD] | [TBD] | [TBD] | [TBD] |
| C | 32 | 0.10 | 150 | [TBD] | [TBD] | [TBD] | [TBD] |

**Selected configuration:** Config B (default: hidden=16, lr=0.05). Selection rationale: lowest validation loss without signs of overfitting. Update after running.

### Teacher confusion matrix (test split)

```
                Predicted
                low  mid  high
Actual low    [     ][    ][    ]
Actual mid    [     ][    ][    ]
Actual high   [     ][    ][    ]
```

*(Replace with actual values after training on real dataset.)*

---

## NSGA-II experiment

Configuration: popSize=24, generations=12, pc=0.9, pm=0.12, seed=42.

| Run | Pareto front size | Best agreement | Min rules | Notes |
|-----|------------------|---------------|-----------|-------|
| 1 (seed=42) | [TBD] | [TBD] | [TBD] | Real dataset |

### Sample Pareto candidates

| Candidate | Rules | Conditions | Teacher agreement | Student high-risk recall |
|-----------|-------|-----------|-------------------|------------------------|
| — | — | — | — | — |

*(Fill after running NSGA-II on real dataset.)*

---

## Safety metrics (selected candidate)

| Metric | Value |
|--------|-------|
| High-risk recall (student on test set) | [TBD] |
| High-risk false negatives (student) | [TBD] |
| Teacher-student agreement (test) | [TBD] |
| Teacher high risk missed by student | [TBD] |

---

## Robustness experiment

Noise sigma fraction: 0.05 (5% of feature magnitude).

| Metric | Clean | Noisy | Delta |
|--------|-------|-------|-------|
| Teacher-student agreement | [TBD] | [TBD] | [TBD] |
| Student high-risk recall | [TBD] | [TBD] | [TBD] |

---

## How to run and record results

```bash
# 1. Validate dataset
curl -X POST http://localhost:3001/api/v1/datasets/validate -H "Content-Type: application/json" -d '{}'

# 2. Prepare splits
curl -X POST http://localhost:3001/api/v1/datasets/prepare -H "Content-Type: application/json" -d '{"seed": 42}'

# 3. Train teacher (config B)
curl -X POST http://localhost:3001/api/v1/teacher/train \
  -H "Content-Type: application/json" \
  -d '{"hiddenSize": 16, "learningRate": 0.05, "epochs": 150, "seed": 42}'

# 4. Run NSGA-II
curl -X POST http://localhost:3001/api/v1/evolution/runs \
  -H "Content-Type: application/json" \
  -d '{"popSize": 24, "generations": 12, "seed": 42}'
```

Paste the returned metrics into the tables above. Record the `runId` values for reproducibility.
