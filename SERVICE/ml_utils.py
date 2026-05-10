"""
ML utilities for the DATA_PARK pipeline.

Supports two models:
  - Logistic Regression baseline (Pipeline with StandardScaler — REQUIRES scaling)
  - Random Forest main model (bare classifier — NO scaling needed)

Both share evaluation helpers, comparison functions, and persistence logic.
"""
from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.impute import SimpleImputer
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


# ---------------------------------------------------------------------------
# Data splitting + feature selection
# ---------------------------------------------------------------------------

def stratified_split(
    df: pd.DataFrame,
    target_col: str,
    test_size: float = 0.2,
    random_state: int = 42,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Stratified train/test split. Returns X_train, X_test, y_train, y_test."""
    X = df.drop(columns=[target_col])
    y = df[target_col]
    return train_test_split(X, y, test_size=test_size, stratify=y, random_state=random_state)


def get_feature_columns(
    df: pd.DataFrame,
    target_col: str,
    exclude_cols: list[str],
) -> list[str]:
    """
    Return numeric columns to use as model features,
    excluding the target, audit columns, and any explicitly excluded columns.
    """
    drop = set([target_col] + exclude_cols)
    return [c for c in df.select_dtypes(include="number").columns if c not in drop]


# ---------------------------------------------------------------------------
# Model factories
# ---------------------------------------------------------------------------

def build_lr_pipeline(random_state: int = 42) -> Pipeline:
    """
    sklearn Pipeline: SimpleImputer (median) → StandardScaler → LogisticRegression.

    WHY PIPELINE (not bare LR):
      - LR coefficients depend on feature scale → StandardScaler required.
      - Wrapping the imputer + scaler in a Pipeline prevents data leakage
        (mean/median learned on train fold only during CV).

    WHY MEDIAN IMPUTATION:
      Income has ~1% nulls in some versions of the dataset. Median is robust
      to outliers and preserves the marginal distribution better than mean.

    Config: class_weight='balanced', max_iter=1000, solver='lbfgs'.
    """
    return Pipeline([
        ("imputer",            SimpleImputer(strategy="median")),
        ("standardscaler",     StandardScaler()),
        ("logisticregression", LogisticRegression(
            class_weight="balanced",
            max_iter=1000,
            solver="lbfgs",
            random_state=random_state,
        )),
    ])


def build_rf_pipeline(random_state: int = 42) -> Pipeline:
    """
    sklearn Pipeline: SimpleImputer (median) → RandomForestClassifier.

    WHY PIPELINE for RF:
      RF doesn't need scaling, but it cannot consume NaN values directly.
      A bare RF would crash on NaN; the imputer guarantees no NaN reaches the model.

    Config: 300 trees, balanced class weight, n_jobs=-1 (all cores).
    """
    return Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("randomforestclassifier", RandomForestClassifier(
            n_estimators=300,
            max_depth=None,
            min_samples_split=5,
            min_samples_leaf=2,
            class_weight="balanced",
            random_state=random_state,
            n_jobs=-1,
        )),
    ])


def build_rf_model(random_state: int = 42) -> RandomForestClassifier:
    """
    DEPRECATED: kept for backwards compatibility. Use build_rf_pipeline() instead,
    which handles NaN safely. This function returns the bare classifier.
    """
    return RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_split=5,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=random_state,
        n_jobs=-1,
    )


# ---------------------------------------------------------------------------
# Training + cross-validation (generic — works for Pipeline or bare model)
# ---------------------------------------------------------------------------

def cross_validate_classifier(
    model: Any,
    X: pd.DataFrame,
    y: pd.Series,
    n_splits: int = 5,
    random_state: int = 42,
) -> dict:
    """
    Stratified K-Fold cross-validation.
    Works for any sklearn-compatible estimator or Pipeline.
    Returns mean ± std for: roc_auc, f1, precision, recall.

    n_jobs=1 here (sequential folds) because the inner estimator (RF) already
    parallelises over trees with n_jobs=-1. Nesting both causes oversubscription
    on Windows — workers compete for cores and slow each other down.
    """
    cv = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=random_state)
    scoring = ["roc_auc", "f1", "precision", "recall"]
    raw = cross_validate(model, X, y, cv=cv, scoring=scoring, n_jobs=1)

    results: dict[str, float] = {}
    for metric in scoring:
        key = f"test_{metric}"
        results[f"{metric}_mean"] = float(np.mean(raw[key]))
        results[f"{metric}_std"]  = float(np.std(raw[key]))
    return results


# ---------------------------------------------------------------------------
# Evaluation
# ---------------------------------------------------------------------------

def evaluate_classifier(
    model: Any,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> dict:
    """
    Compute test-set metrics for any fitted classifier or Pipeline.

    Returns dict with:
      roc_auc, f1, precision, recall, accuracy,
      confusion_matrix (list[list]),
      classification_report (str),
      y_pred (np.ndarray),
      y_pred_proba (np.ndarray — probabilities for class 1)
    """
    y_pred       = model.predict(X_test)
    y_pred_proba = model.predict_proba(X_test)[:, 1]

    return {
        "roc_auc":               float(roc_auc_score(y_test, y_pred_proba)),
        "f1":                    float(f1_score(y_test, y_pred, zero_division=0)),
        "precision":             float(precision_score(y_test, y_pred, zero_division=0)),
        "recall":                float(recall_score(y_test, y_pred, zero_division=0)),
        "accuracy":              float((y_pred == y_test).mean()),
        "confusion_matrix":      confusion_matrix(y_test, y_pred).tolist(),
        "classification_report": classification_report(y_test, y_pred, zero_division=0),
        "y_pred":                y_pred,
        "y_pred_proba":          y_pred_proba,
    }


def precision_recall_at_k(
    y_true: pd.Series | np.ndarray,
    y_pred_proba: np.ndarray,
    k_pcts: list[float],
) -> dict[str, dict[str, float]]:
    """
    For each k% threshold (e.g. [10, 20, 30, 50]):
      - Rank customers by predicted probability descending
      - Target only the top-k% of customers
      - Compute precision and recall within that segment

    Business interpretation:
      "If we only market to the top 20% most likely to respond,
       we capture X% of all actual responders (recall)
       and Y% of those we target do respond (precision)."

    Returns: {"10%": {"precision": ..., "recall": ...}, ...}
    """
    y_true_arr = np.asarray(y_true)
    n = len(y_true_arr)
    # Sort by predicted probability descending
    sorted_indices = np.argsort(y_pred_proba)[::-1]
    results = {}
    for k in k_pcts:
        top_n = max(1, int(np.ceil(n * k / 100)))
        top_idx = sorted_indices[:top_n]
        top_labels = y_true_arr[top_idx]
        tp = int(top_labels.sum())
        prec = tp / top_n
        rec  = tp / max(1, int(y_true_arr.sum()))
        results[f"{k}%"] = {"precision": round(prec, 4), "recall": round(rec, 4), "n_targeted": top_n, "tp": tp}
    return results


# ---------------------------------------------------------------------------
# Multi-model comparison
# ---------------------------------------------------------------------------

def compare_models(
    models: dict[str, Any],
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> pd.DataFrame:
    """
    Evaluate multiple models on the same test set.

    Args:
        models: {"Model Name": fitted_model, ...}

    Returns:
        DataFrame sorted by roc_auc descending, columns:
        [roc_auc, f1, precision, recall, accuracy]
    """
    rows = []
    for name, model in models.items():
        m = evaluate_classifier(model, X_test, y_test)
        rows.append({
            "Model":     name,
            "roc_auc":   round(m["roc_auc"],   4),
            "f1":        round(m["f1"],        4),
            "precision": round(m["precision"], 4),
            "recall":    round(m["recall"],    4),
            "accuracy":  round(m["accuracy"],  4),
        })
    return pd.DataFrame(rows).sort_values("roc_auc", ascending=False).reset_index(drop=True)


# ---------------------------------------------------------------------------
# Plotting helpers
# ---------------------------------------------------------------------------

def plot_confusion_matrix(
    cm: list[list[int]] | np.ndarray,
    ax: plt.Axes | None = None,
    normalize: bool = False,
    title: str = "",
) -> plt.Axes:
    """Seaborn heatmap of a confusion matrix. Returns the Axes."""
    if ax is None:
        _, ax = plt.subplots()
    cm_arr = np.array(cm)
    if normalize:
        cm_arr = cm_arr.astype(float) / cm_arr.sum(axis=1, keepdims=True)
        fmt = ".2f"
    else:
        fmt = "d"
    sns.heatmap(
        cm_arr, annot=True, fmt=fmt, cmap="Blues",
        xticklabels=["No Response", "Response"],
        yticklabels=["No Response", "Response"],
        ax=ax,
    )
    ax.set_xlabel("Predicted")
    ax.set_ylabel("Actual")
    ax.set_title(title or "Confusion Matrix")
    return ax


def plot_roc_curves_overlay(
    models: dict[str, Any],
    X_test: pd.DataFrame,
    y_test: pd.Series,
    ax: plt.Axes | None = None,
) -> plt.Axes:
    """
    Overlay ROC curves for multiple models on a single Axes.
    Each model is labelled with its AUC in the legend.
    """
    if ax is None:
        _, ax = plt.subplots(figsize=(7, 6))
    colors = ["#e74c3c", "#2980b9", "#27ae60", "#8e44ad"]
    for (name, model), color in zip(models.items(), colors):
        proba = model.predict_proba(X_test)[:, 1]
        fpr, tpr, _ = roc_curve(y_test, proba)
        auc = roc_auc_score(y_test, proba)
        ax.plot(fpr, tpr, label=f"{name} (AUC={auc:.3f})", color=color, lw=2)
    ax.plot([0, 1], [0, 1], "k--", lw=1, label="Random")
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.set_title("ROC Curves — Model Comparison")
    ax.legend(loc="lower right")
    ax.grid(alpha=0.3)
    return ax


def plot_lift_charts_overlay(
    models: dict[str, Any],
    X_test: pd.DataFrame,
    y_test: pd.Series,
    ax: plt.Axes | None = None,
) -> plt.Axes:
    """
    Lift chart for multiple models overlaid on a single Axes.
    x: % of customers targeted (sorted by predicted probability)
    y: lift = recall / (% targeted) — how many times better than random
    """
    if ax is None:
        _, ax = plt.subplots(figsize=(7, 6))
    y_arr = np.asarray(y_test)
    colors = ["#e74c3c", "#2980b9", "#27ae60", "#8e44ad"]
    for (name, model), color in zip(models.items(), colors):
        proba = model.predict_proba(X_test)[:, 1]
        order = np.argsort(proba)[::-1]
        total_pos = y_arr.sum()
        n = len(y_arr)
        pcts, lifts = [], []
        for k in range(1, n + 1):
            tp = y_arr[order[:k]].sum()
            pct = k / n * 100
            lift = (tp / total_pos) / (k / n) if k > 0 else 1.0
            pcts.append(pct)
            lifts.append(lift)
        ax.plot(pcts, lifts, label=name, color=color, lw=2)
    ax.axhline(1.0, color="black", linestyle="--", lw=1, label="Random")
    for pct in [10, 20, 30]:
        ax.axvline(pct, color="gray", linestyle=":", lw=1, alpha=0.6)
    ax.set_xlabel("% Customers Targeted")
    ax.set_ylabel("Lift")
    ax.set_title("Lift Charts — Model Comparison")
    ax.legend()
    ax.grid(alpha=0.3)
    return ax


def plot_lr_coefficients(
    lr_pipeline: Pipeline,
    feature_names: list[str],
    top_n: int = 15,
    ax: plt.Axes | None = None,
) -> plt.Axes:
    """
    Horizontal bar plot of the top N LR coefficients by absolute value.
    Green = positive impact (increases P(Response=1))
    Red   = negative impact

    IMPORTANT: coefficients are in the SCALED space — relative magnitudes
    are comparable, but absolute values depend on StandardScaler transforms.
    """
    coefs = lr_pipeline.named_steps["logisticregression"].coef_[0]
    series = pd.Series(coefs, index=feature_names)
    top = series.abs().nlargest(top_n).index
    subset = series[top].sort_values()
    colors = ["#27ae60" if v > 0 else "#e74c3c" for v in subset]
    if ax is None:
        _, ax = plt.subplots(figsize=(8, max(4, top_n // 2)))
    subset.plot(kind="barh", ax=ax, color=colors)
    ax.axvline(0, color="black", lw=0.8)
    ax.set_title(f"Logistic Regression — Top {top_n} Coefficients (scaled space)")
    ax.set_xlabel("Coefficient Value")
    ax.grid(axis="x", alpha=0.3)
    return ax


def _get_rf_classifier(model: Any) -> RandomForestClassifier:
    """Return the underlying RandomForestClassifier, whether `model` is a bare RF or a Pipeline wrapping one."""
    if isinstance(model, Pipeline):
        for _, step in model.steps:
            if isinstance(step, RandomForestClassifier):
                return step
        raise ValueError("Pipeline does not contain a RandomForestClassifier step.")
    return model


def plot_feature_importance(
    rf_model: Any,
    feature_names: list[str],
    top_n: int = 15,
    ax: plt.Axes | None = None,
) -> plt.Axes:
    """
    Horizontal bar plot of top N Random Forest feature importances.
    Accepts either a bare RandomForestClassifier or a Pipeline wrapping one.
    """
    rf = _get_rf_classifier(rf_model)
    importances = pd.Series(rf.feature_importances_, index=feature_names)
    top = importances.nlargest(top_n).sort_values()
    if ax is None:
        _, ax = plt.subplots(figsize=(8, max(4, top_n // 2)))
    top.plot(kind="barh", ax=ax, color="#2980b9")
    ax.set_title(f"Random Forest — Top {top_n} Feature Importances (Gini)")
    ax.set_xlabel("Mean Decrease in Impurity")
    ax.grid(axis="x", alpha=0.3)
    return ax


def plot_features_comparison(
    lr_pipeline: Pipeline,
    rf_model: Any,
    feature_names: list[str],
    top_n: int = 10,
    ax: plt.Axes | None = None,
) -> plt.Axes:
    """
    Side-by-side comparison of LR (|coefficient|) and RF (importance) for the same features.
    Uses the top-N features by RF importance as the reference ranking.
    Both series are normalized to [0,1] for visual comparability.
    Accepts either a bare RandomForestClassifier or a Pipeline wrapping one.
    """
    rf = _get_rf_classifier(rf_model)
    rf_imp = pd.Series(rf.feature_importances_, index=feature_names)
    top_features = rf_imp.nlargest(top_n).index.tolist()

    lr_coef = pd.Series(
        np.abs(lr_pipeline.named_steps["logisticregression"].coef_[0]),
        index=feature_names,
    )

    # Normalize to [0, 1]
    def _norm(s: pd.Series) -> pd.Series:
        rng = s.max() - s.min()
        return (s - s.min()) / rng if rng > 0 else s

    rf_sub = _norm(rf_imp[top_features])
    lr_sub = _norm(lr_coef[top_features])

    compare_df = pd.DataFrame({"RF Importance (norm.)": rf_sub, "|LR Coefficient| (norm.)": lr_sub})
    compare_df = compare_df.sort_values("RF Importance (norm.)", ascending=True)

    if ax is None:
        _, ax = plt.subplots(figsize=(10, max(5, top_n // 2)))
    compare_df.plot(kind="barh", ax=ax, color=["#2980b9", "#e74c3c"], width=0.7)
    ax.set_title(f"Feature Agreement — LR vs RF (top {top_n} by RF importance, normalised)")
    ax.set_xlabel("Normalised importance / |coefficient|")
    ax.legend(loc="lower right")
    ax.grid(axis="x", alpha=0.3)
    return ax


# ---------------------------------------------------------------------------
# Persistence
# ---------------------------------------------------------------------------

def persist_model(
    model: Any,
    feature_names: list[str],
    metrics: dict,
    cv_metrics: dict,
    model_path: Path,
    model_class: str = "",
) -> Path:
    """
    Save model as joblib and write a JSON metadata sidecar.

    Metadata includes: feature_names, test_metrics (roc_auc, f1, precision, recall, accuracy),
    cv_metrics (mean/std per metric), model_class, sklearn_version, trained_at_utc, pipeline_version.

    Returns model_path.
    """
    model_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, model_path)

    # Clean metrics for JSON (remove arrays)
    clean_metrics = {
        k: (float(v) if isinstance(v, (int, float, np.floating)) else str(v))
        for k, v in metrics.items()
        if k not in ("y_pred", "y_pred_proba", "confusion_matrix", "classification_report")
    }
    clean_metrics["confusion_matrix"] = metrics.get("confusion_matrix", [])

    meta = {
        "model_class":      model_class or type(model).__name__,
        "sklearn_version":  sklearn.__version__,
        "trained_at_utc":   datetime.now(timezone.utc).isoformat(),
        "feature_names":    feature_names,
        "n_features":       len(feature_names),
        "test_metrics":     clean_metrics,
        "cv_metrics":       cv_metrics,
    }

    meta_path = model_path.with_name(f"{model_path.stem}_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, default=str)

    return model_path
