# Dataset Documentation

**Owner:** Shriya Dwivedi

## Source

**Maternal Health Risk Dataset**

- UCI Machine Learning Repository: https://archive.ics.uci.edu/dataset/863/maternal+health+risk
- Original contributor: Marzia Ahmed, Mohammod Kashem, Mostafijur Rahman et al.
- License: Creative Commons Attribution 4.0 (CC BY 4.0)
- Approximate size: ~1,014 rows, 7 columns

This dataset must be downloaded independently and placed at `data/Maternal Health Risk Data Set.csv`. It is not committed to this repository.

---

## Features

| Column | Type | Unit | Description |
|--------|------|------|-------------|
| Age | numeric | years | Patient age |
| SystolicBP | numeric | mmHg | Systolic blood pressure |
| DiastolicBP | numeric | mmHg | Diastolic blood pressure |
| BS | numeric | mmol/L | Blood glucose / blood sugar |
| BodyTemp | numeric | °F | Body temperature |
| HeartRate | numeric | bpm | Heart rate |
| RiskLevel | categorical | — | Target: `low risk`, `mid risk`, `high risk` |

---

## Known limitations

1. The dataset is collected from IoT-connected sensors in a clinical setting; it may not represent all community health worker scenarios.
2. Class balance is imperfect (check with `validate_dataframe`).
3. Duplicate rows may exist; they are dropped in preprocessing.
4. Physiological ranges in the dataset may differ from standard reference ranges in other populations.
5. The dataset does not include pregnancy trimester, parity, or comorbidities.

---

## Synthetic fixture

`data/fixtures/synthetic_maternal.csv` is a generated test fixture used when the real CSV is absent.

It has the same column schema but contains **synthetic, non-clinical data** generated for software testing. Metrics computed on this fixture must never be reported as real experimental results. The fixture is clearly labeled as synthetic in all API responses.

---

## Preprocessing pipeline

1. Load CSV (`load_csv`)
2. Normalise column names (`normalize_columns`) — handles common spelling variants
3. Drop rows with invalid or missing feature values (`_clean_df`)
4. Stratified split by RiskLevel: 70% train / 15% val / 15% test
5. Fit z-score normalisation on training split only (`fit_preprocess`)
6. Transform all splits with training parameters (`transform_features`)
7. Map labels to indices: `{low risk: 0, mid risk: 1, high risk: 2}`
8. Save splits + preprocessing state to `artifacts/splits/<id>/`

All preprocessing is fitted on the training split to prevent data leakage.

---

## Validation checks

`validate_dataframe` returns:

- Row count
- Label counts per class
- Missing values per feature
- Duplicate row count
- Issues list (missing columns, unknown labels)
- `valid` boolean

See `backend: POST /api/v1/datasets/validate` and `Dataset Explorer` page.
