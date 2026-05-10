"""
Precompute model predictions + feature importances for the dashboard.

Reads the trained models from MODELS/ and generates:
  - TABLERO/public/predictions.csv   (record_id, lr_proba, rf_proba)
  - TABLERO/public/feature_importances.csv  (feature, rf_importance, lr_coef_abs)

Run ONCE from the DATA_PARK root:
    cd C:\\Portafolio\\DATA_PARK
    python TABLERO/scripts/precompute_predictions.py
"""

from __future__ import annotations

import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

# ── Paths ──────────────────────────────────────────────────────────────
PROJECT_ROOT   = Path(__file__).resolve().parent.parent.parent  # DATA_PARK/
PROCESSED_CSV  = PROJECT_ROOT / "DATA" / "PROCESSED" / "marketing_features.csv"
LR_MODEL_PATH  = PROJECT_ROOT / "MODELS" / "logistic_regression_v1.joblib"
RF_MODEL_PATH  = PROJECT_ROOT / "MODELS" / "random_forest_v1.joblib"
OUT_DIR        = PROJECT_ROOT / "TABLERO" / "public"
PRED_CSV       = OUT_DIR / "predictions.csv"
FEAT_CSV       = OUT_DIR / "feature_importances.csv"

# ── Load data ──────────────────────────────────────────────────────────
print("[1/5] Loading processed dataset...")
df = pd.read_csv(PROCESSED_CSV)
print(f"      {df.shape}")

# ── Prepare features (same as 04_ml_model.ipynb) ──────────────────────
print("[2/5] Preparing features...")
AUDIT_COLS      = ["load_date", "source_file", "record_id", "pipeline_version"]
CATEGORICAL_COLS = ["age_group", "income_bracket", "customer_segment"]
TARGET_COL      = "Response"

df_model = pd.get_dummies(df.drop(columns=AUDIT_COLS), columns=CATEGORICAL_COLS)
feature_cols = [c for c in df_model.select_dtypes(include="number").columns
                if c != TARGET_COL]
X = df_model[feature_cols]

# ── Load models ────────────────────────────────────────────────────────
print("[3/5] Loading models...")
lr = joblib.load(LR_MODEL_PATH)
rf = joblib.load(RF_MODEL_PATH)

# ── Predict probabilities ──────────────────────────────────────────────
print("[4/5] Computing predictions...")
lr_proba = lr.predict_proba(X)[:, 1]
rf_proba = rf.predict_proba(X)[:, 1]

pred_df = pd.DataFrame({
    "record_id": df["record_id"],
    "lr_proba":  lr_proba.round(4),
    "rf_proba":  rf_proba.round(4),
})
OUT_DIR.mkdir(parents=True, exist_ok=True)
pred_df.to_csv(PRED_CSV, index=False)
print(f"      Saved {len(pred_df)} predictions -> {PRED_CSV}")

# ── Feature importances ────────────────────────────────────────────────
print("[5/5] Computing feature importances...")

# RF importances (from inner classifier in pipeline)
rf_clf = rf.named_steps["randomforestclassifier"]
rf_imp = pd.Series(rf_clf.feature_importances_, index=feature_cols)

# LR absolute coefficients (from inner LR in pipeline, SCALED space)
lr_step = lr.named_steps["logisticregression"]
lr_abs  = pd.Series(np.abs(lr_step.coef_[0]), index=feature_cols)

feat_df = pd.DataFrame({
    "feature":       feature_cols,
    "rf_importance": rf_imp.values.round(5),
    "lr_coef_abs":   lr_abs.values.round(5),
}).sort_values("rf_importance", ascending=False)

feat_df.to_csv(FEAT_CSV, index=False)
print(f"      Saved {len(feat_df)} feature importances -> {FEAT_CSV}")

print("\nDone.")
print(f"  predictions.csv        : {PRED_CSV}")
print(f"  feature_importances.csv: {FEAT_CSV}")
