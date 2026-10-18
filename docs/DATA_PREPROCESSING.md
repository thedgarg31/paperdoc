# Data Preprocessing

**Owner:** Shriya Dwivedi

## Pipeline overview

```
Load CSV → Normalise column names → Validate → Clean → Stratified split
             ↓
         Fit z-score on train only
             ↓
         Transform all splits → Save splits + metadata to artifacts/splits/
```

---

## Column normalisation

`normalize_columns` maps common column-name variants to canonical names:

| Input variant | Canonical |
|---------------|-----------|
| `age` | `Age` |
| `systolicbp`, `systolic blood pressure` | `SystolicBP` |
| `diastolicbp` | `DiastolicBP` |
| `bs`, `blood sugar` | `BS` |
| `bodytemp`, `body temperature` | `BodyTemp` |
| `heartrate`, `heart rate` | `HeartRate` |
| `risklevel`, `risk level` | `RiskLevel` |

---

## Cleaning

`_clean_df`:
1. Normalise column names.
2. Strip whitespace from `RiskLevel`; convert to lowercase.
3. Coerce all feature columns to numeric; NaN on failure.
4. Drop rows where any feature is NaN.
5. Drop rows where `RiskLevel` is not in `["low risk", "mid risk", "high risk"]`.

---

## Stratified split

`stratified_split(df, train_ratio=0.70, val_ratio=0.15, seed=42)`:
- Groups rows by `RiskLevel`.
- For each class, shuffles independently with the seeded RNG.
- Takes proportional slices: first 70% → train, next 15% → val, remainder → test.
- Concatenates and shuffles each split.

This ensures each class is represented in all three splits.

---

## Z-score normalisation

`fit_preprocess(train_df)` computes:
```
mean[i] = mean of feature i in train_df
std[i]  = std of feature i in train_df (replace 0 with 1)
```

`transform_features(df, state)` applies:
```
X_scaled = (X_raw - mean) / std
```

**Critical:** `fit_preprocess` is called only on the training split. Validation and test splits are transformed with the training statistics, preventing data leakage.

---

## Saving splits

`save_splits` writes to `artifacts/splits/<run_id>/`:
- `train.csv`
- `val.csv`
- `test.csv`
- `preprocess.json` — contains means, stds, label mapping, feature names, seed

The preprocessing state is saved alongside the splits so the teacher artifact can be loaded and applied to new data without re-running preprocessing.

---

## Label mapping

```python
LABEL_ORDER = ["low risk", "mid risk", "high risk"]
LABEL_TO_INDEX = {l: i for i, l in enumerate(LABEL_ORDER)}
# → {"low risk": 0, "mid risk": 1, "high risk": 2}
```

The mapping is fixed by index position in `LABEL_ORDER`. It is saved in `preprocess.json` to ensure consistency across all uses.
