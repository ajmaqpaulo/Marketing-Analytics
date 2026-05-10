"""Centralized paths and constants for the DATA_PARK pipeline."""
from __future__ import annotations
from pathlib import Path

# Project root resolved from this file's location
PROJECT_ROOT: Path = Path(__file__).resolve().parent.parent

# Data layers
DATA_DIR: Path = PROJECT_ROOT / "DATA"
RAW_DIR: Path = DATA_DIR / "RAW"
STAGING_DIR: Path = DATA_DIR / "STAGING"
PROCESSED_DIR: Path = DATA_DIR / "PROCESSED"

# Run reports
ETL_RUNS_DIR: Path = STAGING_DIR / "_runs"
ELT_RUNS_DIR: Path = PROCESSED_DIR / "_runs"

# Models
MODELS_DIR: Path = PROJECT_ROOT / "MODELS"

# Source files
RAW_CSV: Path = RAW_DIR / "ifood_df.csv"
STAGING_CSV: Path = STAGING_DIR / "marketing_clean.csv"
PROCESSED_CSV: Path = PROCESSED_DIR / "marketing_features.csv"

# Pipeline metadata
PIPELINE_VERSION: str = "1.0.0"
RANDOM_STATE: int = 42

# Columns to drop (constants, no information)
COLUMNS_TO_DROP: list[str] = ["Z_CostContact", "Z_Revenue"]

# Quality thresholds
INCOME_MIN: float = 0.0
INCOME_MAX_REASONABLE: float = 200_000.0  # flag above this value
AGE_MIN: int = 18
AGE_MAX: int = 100
RECENCY_MAX: int = 100  # days

# ML config
TARGET_COL: str = "Response"
TEST_SIZE: float = 0.20
N_SPLITS_CV: int = 5

# Make sure dirs exist when imported
for _d in [STAGING_DIR, PROCESSED_DIR, ETL_RUNS_DIR, ELT_RUNS_DIR, MODELS_DIR]:
    _d.mkdir(parents=True, exist_ok=True)
