"""
ETL utilities for the DATA_PARK pipeline.

Provides schema validation, data quality checks, profiling, audit columns,
and run-report generation used by 01_etl.ipynb.
"""
from __future__ import annotations

import hashlib
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
import pandera as pa
from pandera import Column, Check, DataFrameSchema

from SERVICE.config import (
    AGE_MAX,
    AGE_MIN,
    INCOME_MAX_REASONABLE,
    PIPELINE_VERSION,
)


# ---------------------------------------------------------------------------
# Custom exceptions
# ---------------------------------------------------------------------------

class SchemaValidationError(Exception):
    """Raised when the input CSV does not match the expected pandera schema."""


class DataQualityError(Exception):
    """Raised when domain-level quality checks (consistency, ranges) fail hard."""


# ---------------------------------------------------------------------------
# Logger
# ---------------------------------------------------------------------------

def get_logger(name: str, level: int = logging.INFO) -> logging.Logger:
    """
    Return a named logger with a consistent format.
    Idempotent: calling twice with the same name does NOT add duplicate handlers.
    """
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger
    logger.setLevel(level)
    handler = logging.StreamHandler()
    handler.setLevel(level)
    formatter = logging.Formatter(
        fmt="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    return logger


# ---------------------------------------------------------------------------
# File hashing
# ---------------------------------------------------------------------------

def hash_file(path: Path, algo: str = "md5") -> str:
    """Return hex digest of a file. Useful for detecting input changes between runs."""
    h = hashlib.new(algo)
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


# ---------------------------------------------------------------------------
# Load + audit
# ---------------------------------------------------------------------------

def load_csv_with_audit(path: Path, logger: logging.Logger) -> tuple[pd.DataFrame, dict]:
    """
    Load a CSV and return (df, audit_dict).

    audit_dict keys:
      source_file, file_size_bytes, file_hash_md5, rows, cols, load_date_utc
    """
    logger.info("Loading: %s", path)
    df = pd.read_csv(path)
    audit: dict[str, Any] = {
        "source_file": path.name,
        "source_path": str(path),
        "file_size_bytes": path.stat().st_size,
        "file_hash_md5": hash_file(path, "md5"),
        "rows": len(df),
        "cols": len(df.columns),
        "load_date_utc": datetime.now(timezone.utc).isoformat(),
    }
    logger.info("Loaded %d rows × %d cols | MD5: %s", audit["rows"], audit["cols"], audit["file_hash_md5"])
    return df, audit


# ---------------------------------------------------------------------------
# Data profiling
# ---------------------------------------------------------------------------

def profile_dataframe(df: pd.DataFrame) -> dict:
    """
    Snapshot of a DataFrame: shape, dtypes, null counts, unique counts,
    and numeric descriptive stats. Returns a JSON-serializable dict.
    """
    desc = df.describe(include="all").to_dict()
    # Convert numpy types to Python natives for JSON serialisation
    def _native(v: Any) -> Any:
        try:
            return v.item()
        except AttributeError:
            return v

    profile: dict[str, Any] = {
        "shape": list(df.shape),
        "columns": list(df.columns),
        "dtypes": {c: str(t) for c, t in df.dtypes.items()},
        "null_counts": df.isnull().sum().to_dict(),
        "null_pct": (df.isnull().mean() * 100).round(2).to_dict(),
        "unique_counts": df.nunique().to_dict(),
        "describe": {
            col: {k: _native(v) for k, v in stats.items() if pd.notna(v)}
            for col, stats in desc.items()
        },
    }
    return profile


# ---------------------------------------------------------------------------
# Schema
# ---------------------------------------------------------------------------

def build_input_schema() -> DataFrameSchema:
    """
    Pandera schema for the RAW ifood_df.csv (39 columns).
    Validates types, ranges, and allowed values before any transformation.
    """
    binary_check = Check.isin([0, 1])

    return DataFrameSchema(
        columns={
            "Income":              Column(float, nullable=True, checks=Check.ge(0)),
            "Kidhome":             Column(int,   checks=[Check.ge(0), Check.le(5)]),
            "Teenhome":            Column(int,   checks=[Check.ge(0), Check.le(5)]),
            "Recency":             Column(int,   checks=[Check.ge(0), Check.le(200)]),
            "MntWines":            Column(int,   checks=Check.ge(0)),
            "MntFruits":           Column(int,   checks=Check.ge(0)),
            "MntMeatProducts":     Column(int,   checks=Check.ge(0)),
            "MntFishProducts":     Column(int,   checks=Check.ge(0)),
            "MntSweetProducts":    Column(int,   checks=Check.ge(0)),
            "MntGoldProds":        Column(int,   checks=Check.ge(0)),
            "NumDealsPurchases":   Column(int,   checks=Check.ge(0)),
            "NumWebPurchases":     Column(int,   checks=Check.ge(0)),
            "NumCatalogPurchases": Column(int,   checks=Check.ge(0)),
            "NumStorePurchases":   Column(int,   checks=Check.ge(0)),
            "NumWebVisitsMonth":   Column(int,   checks=Check.ge(0)),
            "AcceptedCmp1":        Column(int,   checks=binary_check),
            "AcceptedCmp2":        Column(int,   checks=binary_check),
            "AcceptedCmp3":        Column(int,   checks=binary_check),
            "AcceptedCmp4":        Column(int,   checks=binary_check),
            "AcceptedCmp5":        Column(int,   checks=binary_check),
            "Complain":            Column(int,   checks=binary_check),
            "Z_CostContact":       Column(int),
            "Z_Revenue":           Column(int),
            "Response":            Column(int,   checks=binary_check),
            "Age":                 Column(int,   checks=[Check.ge(AGE_MIN), Check.le(AGE_MAX)]),
            "Customer_Days":       Column(int,   checks=Check.ge(0)),
            "marital_Divorced":    Column(int,   checks=binary_check),
            "marital_Married":     Column(int,   checks=binary_check),
            "marital_Single":      Column(int,   checks=binary_check),
            "marital_Together":    Column(int,   checks=binary_check),
            "marital_Widow":       Column(int,   checks=binary_check),
            "education_2n Cycle":  Column(int,   checks=binary_check),
            "education_Basic":     Column(int,   checks=binary_check),
            "education_Graduation":Column(int,   checks=binary_check),
            "education_Master":    Column(int,   checks=binary_check),
            "education_PhD":       Column(int,   checks=binary_check),
            "MntTotal":            Column(int,   checks=Check.ge(0)),
            # MntRegularProds = MntTotal - MntGoldProds can be negative when
            # gold purchases exceed total in the dataset's own derivation. No ge(0).
            "MntRegularProds":     Column(int),
            "AcceptedCmpOverall":  Column(int,   checks=[Check.ge(0), Check.le(5)]),
        },
        strict=False,  # allow extra columns without failure
        coerce=False,
    )


def validate_schema(
    df: pd.DataFrame,
    schema: DataFrameSchema,
    logger: logging.Logger,
) -> pd.DataFrame:
    """
    Validate df against pandera schema.
    Raises SchemaValidationError with detail on first failure.
    Returns the validated (unchanged) DataFrame on success.
    """
    logger.info("Running schema validation...")
    try:
        validated = schema.validate(df, lazy=True)
        logger.info("Schema validation passed.")
        return validated
    except pa.errors.SchemaErrors as exc:
        msg = f"Schema validation failed:\n{exc.failure_cases}"
        logger.error(msg)
        raise SchemaValidationError(msg) from exc


# ---------------------------------------------------------------------------
# Data quality checks
# ---------------------------------------------------------------------------

def check_data_quality(df: pd.DataFrame, logger: logging.Logger) -> dict:
    """
    Domain-level checks beyond pandera type validation.

    Checks (HARD = raises DataQualityError on failure):
      - marital one-hot consistency: exactly 1 flag per row  [HARD]
      - education one-hot consistency: exactly 1 flag per row [HARD]
      - AcceptedCmpOverall == sum(AcceptedCmp1..5)            [HARD]
      - MntTotal approximately == sum of Mnt* cols            [SOFT — logged only]
      - Income extreme values flagged (> INCOME_MAX_REASONABLE) [SOFT]

    Returns dict {check_name: {status, detail}}.
    """
    logger.info("Running data quality checks...")
    results: dict[str, Any] = {}

    # --- Marital consistency (HARD) ---
    marital_cols = [c for c in df.columns if c.startswith("marital_")]
    marital_sum = df[marital_cols].sum(axis=1)
    bad_marital = int((marital_sum != 1).sum())
    results["marital_one_hot_consistency"] = {
        "status": "pass" if bad_marital == 0 else "fail",
        "rows_violating": bad_marital,
    }
    if bad_marital > 0:
        raise DataQualityError(f"marital one-hot: {bad_marital} rows have != 1 flag set.")

    # --- Education consistency (HARD) ---
    edu_cols = [c for c in df.columns if c.startswith("education_")]
    edu_sum = df[edu_cols].sum(axis=1)
    bad_edu = int((edu_sum != 1).sum())
    results["education_one_hot_consistency"] = {
        "status": "pass" if bad_edu == 0 else "fail",
        "rows_violating": bad_edu,
    }
    if bad_edu > 0:
        raise DataQualityError(f"education one-hot: {bad_edu} rows have != 1 flag set.")

    # --- AcceptedCmpOverall consistency (HARD) ---
    cmp_cols = ["AcceptedCmp1", "AcceptedCmp2", "AcceptedCmp3", "AcceptedCmp4", "AcceptedCmp5"]
    computed_overall = df[cmp_cols].sum(axis=1)
    mismatch_overall = int((computed_overall != df["AcceptedCmpOverall"]).sum())
    results["accepted_cmp_overall_consistency"] = {
        "status": "pass" if mismatch_overall == 0 else "fail",
        "rows_mismatching": mismatch_overall,
    }
    if mismatch_overall > 0:
        raise DataQualityError(f"AcceptedCmpOverall mismatch in {mismatch_overall} rows.")

    # --- MntTotal soft check ---
    mnt_cols = ["MntWines", "MntFruits", "MntMeatProducts", "MntFishProducts", "MntSweetProducts", "MntGoldProds"]
    computed_mnt = df[mnt_cols].sum(axis=1)
    mismatch_mnt = int((computed_mnt != df["MntTotal"]).sum())
    results["mnt_total_consistency"] = {
        "status": "warning" if mismatch_mnt > 0 else "pass",
        "rows_mismatching": mismatch_mnt,
    }
    if mismatch_mnt > 0:
        logger.warning("MntTotal mismatch in %d rows (includes MntGoldProds in total vs not in regular).", mismatch_mnt)

    # --- Income extreme values (SOFT) ---
    income_series = df["Income"].dropna()
    extreme_income = int((income_series > INCOME_MAX_REASONABLE).sum())
    results["income_extreme_values"] = {
        "status": "warning" if extreme_income > 0 else "pass",
        "count_above_threshold": extreme_income,
        "threshold": INCOME_MAX_REASONABLE,
    }
    if extreme_income > 0:
        logger.warning("%d rows have Income > %.0f — flagged, NOT dropped.", extreme_income, INCOME_MAX_REASONABLE)

    logger.info("Quality checks complete: %s", {k: v["status"] for k, v in results.items()})
    return results


# ---------------------------------------------------------------------------
# Outlier detection
# ---------------------------------------------------------------------------

def detect_outliers_iqr(series: pd.Series, k: float = 1.5) -> pd.Series:
    """
    Return boolean mask (True = outlier) using the IQR rule.
    Null values are excluded from the IQR computation and are NOT flagged as outliers.
    """
    q1 = series.quantile(0.25)
    q3 = series.quantile(0.75)
    iqr = q3 - q1
    lower = q1 - k * iqr
    upper = q3 + k * iqr
    return (series < lower) | (series > upper)


# ---------------------------------------------------------------------------
# Audit columns
# ---------------------------------------------------------------------------

def add_audit_columns(
    df: pd.DataFrame,
    source_file: str,
    pipeline_version: str = PIPELINE_VERSION,
) -> pd.DataFrame:
    """
    Return a new DataFrame with four audit columns prepended:
      load_date     — UTC ISO-8601 timestamp of this run
      source_file   — original filename
      record_id     — sequential integer 1..N
      pipeline_version — semver string from config
    Does NOT mutate the input DataFrame.
    """
    out = df.copy()
    now_utc = datetime.now(timezone.utc).isoformat()
    out.insert(0, "load_date",        now_utc)
    out.insert(1, "source_file",      source_file)
    out.insert(2, "record_id",        range(1, len(df) + 1))
    out.insert(3, "pipeline_version", pipeline_version)
    return out


# ---------------------------------------------------------------------------
# Write + run report
# ---------------------------------------------------------------------------

def write_csv_with_run_report(
    df: pd.DataFrame,
    out_csv: Path,
    runs_dir: Path,
    run_metadata: dict,
    logger: logging.Logger,
) -> Path:
    """
    Write df to out_csv and save a JSON run report to runs_dir.

    run_metadata should contain at minimum:
      stage, started_at, rows_in, columns_dropped, quality_checks, outliers_count

    Additional fields (ended_at, duration_s, rows_out, file_hash_out) are added here.
    Returns the Path of the saved JSON run report.
    """
    runs_dir.mkdir(parents=True, exist_ok=True)

    # Write CSV
    df.to_csv(out_csv, index=False)
    out_hash = hash_file(out_csv, "md5")
    logger.info("Written: %s (%d rows × %d cols)", out_csv, len(df), len(df.columns))

    # Finalize metadata — single end-time used for both file timestamp and ended_at field
    ended_dt = datetime.now(timezone.utc)
    ended_at = ended_dt.isoformat()
    started_at = run_metadata.get("started_at", ended_at)
    try:
        duration_s = (
            ended_dt - datetime.fromisoformat(started_at)
        ).total_seconds()
    except Exception:
        duration_s = 0.0

    report = {
        **run_metadata,
        "ended_at": ended_at,
        "duration_s": round(duration_s, 2),
        "output": {
            "file": out_csv.name,
            "path": str(out_csv),
            "rows": len(df),
            "cols": len(df.columns),
            "hash_md5": out_hash,
        },
    }

    # Save report — same timestamp as ended_at (consistency between filename and content)
    stage = run_metadata.get("stage", "unknown")
    ts = ended_dt.strftime("%Y%m%dT%H%M%S")
    report_path = runs_dir / f"{stage}_{ts}.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, default=str)

    logger.info("Run report saved: %s", report_path)
    return report_path
