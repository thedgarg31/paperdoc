"""Dataset column aliases and validation bounds (engineering ranges, not clinical cutoffs)."""

FEATURE_ALIASES = {
    "age": "Age",
    "systolicbp": "SystolicBP",
    "systolic blood pressure": "SystolicBP",
    "diastolicbp": "DiastolicBP",
    "diastolic blood pressure": "DiastolicBP",
    "bs": "BS",
    "blood sugar": "BS",
    "bodytemp": "BodyTemp",
    "body temperature": "BodyTemp",
    "heartrate": "HeartRate",
    "heart rate": "HeartRate",
    "risklevel": "RiskLevel",
    "risk level": "RiskLevel",
}

# Provisional plausibility bounds for validation (require clinical review for deployment).
FEATURE_BOUNDS = {
    "Age": (10.0, 70.0),
    "SystolicBP": (70.0, 200.0),
    "DiastolicBP": (40.0, 130.0),
    "BS": (4.0, 25.0),
    "BodyTemp": (35.0, 42.0),
    "HeartRate": (40.0, 150.0),
}
