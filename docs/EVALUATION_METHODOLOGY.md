# Evaluation Methodology

**Owner:** Anant Arora

## Core distinction

This project measures **teacher-student agreement** (distillation fidelity), not independent predictive validity. The teacher neural network is used as a reference oracle. Whether the teacher itself generalises well to real-world maternal health data is a separate, clinically important question that requires expert review.

---

## Split protocol

| Split | Proportion | Use |
|-------|-----------|-----|
| Train | 70% | Fit neural network weights; fit z-score parameters |
| Validation | 15% | Monitor overfitting during training; GA optimisation target |
| Test | 15% | Final metrics only — not seen during training or evolution |

- Splits are stratified by RiskLevel to preserve class balance.
- The split seed is saved with every run.
- NSGA-II uses the train+validation split for fitness evaluation; the test split is reserved for final reporting.
- Hyperparameter selection uses validation loss, never test-set performance.

---

## Teacher metrics

| Metric | Definition |
|--------|-----------|
| Accuracy | `correct / total` |
| Macro precision | Mean per-class TP/(TP+FP) |
| Macro recall | Mean per-class TP/(TP+FN) |
| Macro F1 | Harmonic mean of macro P and R |
| Confusion matrix | 3×3 count matrix |
| High-risk recall | `TP_high / (TP_high + FN_high)` |
| High-risk false negatives | Count of true high-risk cases predicted as lower risk |

---

## Teacher-student comparison

| Metric | Definition |
|--------|-----------|
| Teacher-student agreement | Fraction of cases where both models predict the same class |
| Student accuracy | Student's accuracy vs. ground-truth labels (separate from agreement) |
| Student high-risk recall | Student's recall on the high-risk class |
| Student high-risk false negatives | Cases where true label = high risk but student predicts lower |

**Key:** A student with high teacher agreement but poor high-risk recall is worse than a student with moderate agreement but good high-risk recall.

---

## Pareto frontier interpretation

The Pareto curve plots teacher agreement (y-axis) against active rule count (x-axis). Each non-dominated point represents a rulebook where no other rulebook achieves both higher agreement and fewer rules simultaneously.

The user selects a point based on their acceptable complexity budget. The recommended interpretation:

- High agreement + many rules → closer imitation of teacher but harder to print compactly
- Lower agreement + few rules → simpler card but more high-risk misses possible
- Always check high-risk recall at the selected operating point

---

## Safety-first analysis

The safety analysis, computed in `disagreements.py`, counts:

1. `teacherHighMissedByStudent`: teacher predicts high risk, student predicts lower → worst outcome
2. `studentHighMissedByTeacher`: student predicts high risk, teacher predicts lower → over-referral
3. Cases in disagreement that involve any high-risk prediction

A card that misses a high-risk case is more dangerous than one that over-refers. The `highRiskFalseNegatives` count from the teacher's evaluation and the `studentHighRiskRecall` from the student's evaluation are the two primary safety metrics.

---

## Robustness

The robustness experiment adds Gaussian noise to each feature value, scaled as `N(0, sigma_fraction × max(|x|, 1))`. This simulates measurement error (e.g., a worn blood pressure cuff).

Metrics compared before and after noise:

- Teacher-student agreement
- Student high-risk recall

This is a synthetic stress test. It does not simulate real measurement device characteristics and should not be interpreted as evidence of clinical robustness.
