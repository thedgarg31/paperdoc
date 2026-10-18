"""Runtime paths and seeds for the ML service."""

from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DATA_DIR = Path(os.environ.get("PAPERDOC_DATA_DIR", ROOT / "data"))
ARTIFACTS_DIR = Path(os.environ.get("PAPERDOC_ARTIFACTS_DIR", ROOT / "artifacts"))
DEFAULT_SEED = int(os.environ.get("PAPERDOC_RANDOM_SEED", "42"))

FEATURE_NAMES = [
    "Age",
    "SystolicBP",
    "DiastolicBP",
    "BS",
    "BodyTemp",
    "HeartRate",
]
LABEL_ORDER = ["low risk", "mid risk", "high risk"]
LABEL_TO_INDEX = {l: i for i, l in enumerate(LABEL_ORDER)}
