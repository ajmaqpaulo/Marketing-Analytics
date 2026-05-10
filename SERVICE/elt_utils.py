"""
ELT utilities for the DATA_PARK pipeline.

Feature engineering transformations applied to the STAGING (clean) data
to produce the PROCESSED (feature-rich) dataset used by ML and the dashboard.
"""
from __future__ import annotations

import logging
from typing import Any

import numpy as np
import pandas as pd


# ---------------------------------------------------------------------------
# Individual feature derivations
# ---------------------------------------------------------------------------

def derive_total_children(df: pd.DataFrame) -> pd.Series:
    """Total children at home: Kidhome + Teenhome → total_children (int)."""
    return (df["Kidhome"] + df["Teenhome"]).rename("total_children")


def derive_has_partner(df: pd.DataFrame) -> pd.Series:
    """
    Binary flag: 1 if customer is Married or Together, 0 otherwise.
    Derived from one-hot encoded marital_* columns.
    """
    return (
        (df["marital_Married"] | df["marital_Together"])
        .astype(int)
        .rename("has_partner")
    )


def derive_education_level(df: pd.DataFrame) -> pd.Series:
    """
    Ordinal encoding of education from one-hot columns.
    Mapping: Basic=1, 2n Cycle=2, Graduation=3, Master=4, PhD=5.
    Returns 0 for unknown (should not occur after schema validation).
    """
    conditions = [
        df["education_Basic"]        == 1,
        df["education_2n Cycle"]     == 1,
        df["education_Graduation"]   == 1,
        df["education_Master"]       == 1,
        df["education_PhD"]          == 1,
    ]
    choices = [1, 2, 3, 4, 5]
    return pd.Series(
        np.select(conditions, choices, default=0),
        index=df.index,
        name="education_level",
        dtype=int,
    )


def derive_age_group(df: pd.DataFrame, age_col: str = "Age") -> pd.Series:
    """Bucket Age into labelled ranges: 18-29, 30-44, 45-59, 60+."""
    bins   = [17, 29, 44, 59, 120]
    labels = ["18-29", "30-44", "45-59", "60+"]
    return pd.cut(
        df[age_col],
        bins=bins,
        labels=labels,
        right=True,
    ).rename("age_group")


def derive_income_bracket(df: pd.DataFrame, income_col: str = "Income") -> pd.Series:
    """
    Quartile-based income bracket: low, mid_low, mid_high, high.
    NaN incomes are left as NaN in the output.
    """
    return pd.qcut(
        df[income_col],
        q=4,
        labels=["low", "mid_low", "mid_high", "high"],
        duplicates="drop",
    ).rename("income_bracket")


def derive_spend_ratios(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute share of each purchase channel as a fraction of total purchases.

    Channels: web, store, catalog, deals.
    Customers with zero total purchases get 0.0 for all ratios (no division-by-zero).
    Returns a DataFrame with columns: pct_web, pct_store, pct_catalog, pct_deals.
    """
    channels = {
        "pct_web":     "NumWebPurchases",
        "pct_store":   "NumStorePurchases",
        "pct_catalog": "NumCatalogPurchases",
        "pct_deals":   "NumDealsPurchases",
    }
    total = df[list(channels.values())].sum(axis=1).replace(0, np.nan)
    ratios = pd.DataFrame(index=df.index)
    for new_col, src_col in channels.items():
        ratios[new_col] = (df[src_col] / total).fillna(0.0).round(4)
    return ratios


def compute_rfm_scores(df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute RFM (Recency, Frequency, Monetary) quintile scores (1-5, where 5 is best).

    R: lower Recency (fewer days since last purchase) = higher score
    F: total purchases (web + store + catalog + deals) — higher = better
    M: MntTotal (total spending) — higher = better

    Returns DataFrame with: rfm_recency, rfm_frequency, rfm_monetary, rfm_score
    rfm_score = R*100 + F*10 + M (composite for easy sorting)
    """
    out = pd.DataFrame(index=df.index)

    # R: reverse quintile (low Recency → high score)
    out["rfm_recency"] = pd.qcut(
        df["Recency"].rank(method="first", ascending=True),
        q=5,
        labels=[5, 4, 3, 2, 1],
        duplicates="drop",
    ).astype(int)

    # F: total purchases
    total_purchases = (
        df["NumWebPurchases"]
        + df["NumStorePurchases"]
        + df["NumCatalogPurchases"]
        + df["NumDealsPurchases"]
    )
    out["rfm_frequency"] = pd.qcut(
        total_purchases.rank(method="first"),
        q=5,
        labels=[1, 2, 3, 4, 5],
        duplicates="drop",
    ).astype(int)

    # M: total spending
    out["rfm_monetary"] = pd.qcut(
        df["MntTotal"].rank(method="first"),
        q=5,
        labels=[1, 2, 3, 4, 5],
        duplicates="drop",
    ).astype(int)

    out["rfm_score"] = (
        out["rfm_recency"] * 100
        + out["rfm_frequency"] * 10
        + out["rfm_monetary"]
    )
    return out


def derive_customer_segment(df: pd.DataFrame, mnt_col: str = "MntTotal") -> pd.Series:
    """
    Quartile-based customer value segment.
    Q1 = low_value, Q2 = mid_value, Q3 = high_value, Q4 = top_value.
    """
    return pd.qcut(
        df[mnt_col],
        q=4,
        labels=["low_value", "mid_value", "high_value", "top_value"],
        duplicates="drop",
    ).rename("customer_segment")


def derive_acceptance_rate(df: pd.DataFrame) -> pd.Series:
    """
    Mean acceptance rate across the 5 previous campaigns.
    sum(AcceptedCmp1..5) / 5 → acceptance_rate (float, 0.0-1.0).
    """
    cmp_cols = ["AcceptedCmp1", "AcceptedCmp2", "AcceptedCmp3", "AcceptedCmp4", "AcceptedCmp5"]
    return (df[cmp_cols].sum(axis=1) / 5).rename("acceptance_rate")


# ---------------------------------------------------------------------------
# Orchestrator
# ---------------------------------------------------------------------------

def build_features(df_clean: pd.DataFrame, logger: logging.Logger) -> pd.DataFrame:
    """
    Apply all feature derivations to the STAGING-cleaned DataFrame.

    New columns added:
      total_children, has_partner, education_level,
      age_group, income_bracket,
      pct_web, pct_store, pct_catalog, pct_deals,
      rfm_recency, rfm_frequency, rfm_monetary, rfm_score,
      customer_segment, acceptance_rate

    Returns df_clean with new columns appended (original columns preserved).
    Does NOT mutate the input.
    """
    df = df_clean.copy()
    original_cols = list(df.columns)

    logger.info("Deriving features from %d rows × %d cols...", len(df), len(df.columns))

    # Scalar features
    df["total_children"]   = derive_total_children(df)
    df["has_partner"]      = derive_has_partner(df)
    df["education_level"]  = derive_education_level(df)
    df["age_group"]        = derive_age_group(df)
    df["income_bracket"]   = derive_income_bracket(df)
    df["acceptance_rate"]  = derive_acceptance_rate(df)
    df["customer_segment"] = derive_customer_segment(df)

    # Spend ratios (returns DataFrame — merge in)
    spend_ratios = derive_spend_ratios(df)
    df = pd.concat([df, spend_ratios], axis=1)

    # RFM (returns DataFrame — merge in)
    rfm = compute_rfm_scores(df)
    df = pd.concat([df, rfm], axis=1)

    new_cols = [c for c in df.columns if c not in original_cols]
    logger.info("Features added (%d): %s", len(new_cols), new_cols)
    return df
