# Fitness Objectives

**Owner:** Anant Arora

## Overview

NSGA-II minimises three objectives simultaneously. All are expressed as minimisation to simplify dominance comparison.

---

## Objective 1: Disagreement

```
f1 = 1 - agreement(fuzzy_student, teacher)
```

Where `agreement` is the fraction of cases in the optimisation split where the fuzzy student and teacher predict the same risk category.

- `f1 = 0` → perfect teacher imitation
- `f1 = 1` → complete disagreement

**Why imitate the teacher, not the labels?** The NSGA-II sees the teacher's predictions, not the dataset's ground-truth labels. This makes it a distillation process. Reporting "teacher-student agreement" vs "student accuracy against ground truth" are distinct metrics and are reported separately.

---

## Objective 2: Active rules

```
f2 = count_active_rules(rulebook)
```

The number of rules with `enabled = True`. Fewer rules → simpler card → easier for a health worker to apply.

---

## Objective 3: Active conditions

```
f3 = count_rule_conditions(rulebook)
```

Total antecedent conditions across all enabled rules. This penalises rules with many conditions even if the total rule count is low.

---

## Combined minimisation vector

```
objectives = [f1, f2, f3]
```

Dominance: `a` dominates `b` iff `a[i] ≤ b[i]` for all i and `a[i] < b[i]` for at least one i.

---

## Why not use a weighted sum?

A single weighted score `w1*f1 + w2*f2 + w3*f3` requires choosing weights in advance. The optimal weights depend on the deployment context (high-volume screening vs. high-stakes individual assessment). NSGA-II avoids this choice by producing the full Pareto front.

---

## Evaluation split

Objectives are evaluated on the combined train+validation split during evolution. The test split is withheld until final reporting. This is documented in `EVALUATION_METHODOLOGY.md`.
