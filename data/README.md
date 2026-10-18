# Dataset placement

## Expected dataset

Place the **Maternal Health Risk Data Set** CSV here (commonly distributed via [Kaggle — Maternal Health Risk Data](https://www.kaggle.com/datasets/andrewmvd/maternal-health-risk-data)).

Canonical columns after normalization:

| Column | Description |
|--------|-------------|
| Age | Years |
| SystolicBP | mmHg |
| DiastolicBP | mmHg |
| BS | mmol/L (verify units in your copy) |
| BodyTemp | °F or °C — verify against source documentation |
| HeartRate | bpm |
| RiskLevel | `low risk`, `mid risk`, `high risk` |

**Do not commit private or identifiable patient data.**

## Synthetic fixture

`fixtures/synthetic_maternal.csv` is labeled **synthetic** for software tests only. Do not report metrics from it as real clinical results.

## Provenance checklist

1. Record download URL and access date in `docs/DATASET_DOCUMENTATION.md`.
2. Record license terms from the data publisher.
3. Run `POST /api/v1/datasets/validate` after placing the file.
