/**
 * Number / currency / date formatters — powered by d3-format.
 * Single source of truth for all display values in the dashboard.
 */

import { format } from "d3";

// ── Numeric formatters ──────────────────────────────────────────────────

/** 1,234 */
export const fmtInt = format(",d");

/** 1.2k or 1.4M */
export function fmtCompact(n: number): string {
  if (n >= 1_000_000) return format(".2s")(n).replace("G", "B");
  if (n >= 10_000) return format(".1s")(n);
  if (n >= 1_000) return format(".1s")(n);
  return fmtInt(n);
}

/** €1,234 */
export function fmtCurrency(n: number): string {
  return "€" + fmtInt(Math.round(n));
}

/** €1.2k / €3.4M */
export function fmtCurrencyCompact(n: number): string {
  return "€" + fmtCompact(n);
}

/** 15.1% */
export const fmtPct1 = format(".1%");

/** 15% */
export const fmtPct0 = format(".0%");

/** 0.9155 */
export const fmtFloat3 = format(".3f");
export const fmtFloat4 = format(".4f");

/** 0.081 */
export const fmtImportance = format(".3f");

/** Probability bar: 0.85 → "0.85" */
export function fmtProba(n: number): string {
  return format(".3f")(n);
}

// ── KPI hero values ─────────────────────────────────────────────────────

/**
 * Choose the most readable representation for a KPI card.
 * Automatically selects currency, compact, or pct based on the valueType.
 */
export type KpiFormat = "count" | "currency" | "pct" | "days" | "score";

export function fmtKpi(n: number, type: KpiFormat): string {
  switch (type) {
    case "count":    return fmtInt(Math.round(n));
    case "currency": return fmtCurrencyCompact(n);
    case "pct":      return fmtPct1(n);
    case "days":     return Math.round(n).toString() + " d";
    case "score":    return format(".0f")(n);
    default:         return String(n);
  }
}

// ── Campaign name labels ────────────────────────────────────────────────

export const CAMPAIGN_LABELS: Record<string, string> = {
  AcceptedCmp1: "Campaign 1",
  AcceptedCmp2: "Campaign 2",
  AcceptedCmp3: "Campaign 3",
  AcceptedCmp4: "Campaign 4",
  AcceptedCmp5: "Campaign 5",
  Response:     "Final Campaign",
};

// ── Spend category labels ───────────────────────────────────────────────

export const SPEND_LABELS: Record<string, string> = {
  MntWines:       "Wines",
  MntFruits:      "Fruits",
  MntMeatProducts:"Meat",
  MntFishProducts:"Fish",
  MntSweetProducts:"Sweets",
  MntGoldProds:   "Gold",
};

// ── Channel labels ──────────────────────────────────────────────────────

export const CHANNEL_LABELS: Record<string, string> = {
  pct_web:     "Web",
  pct_store:   "Store",
  pct_catalog: "Catalog",
  pct_deals:   "Deals",
};

// ── Segment labels ──────────────────────────────────────────────────────

export const SEGMENT_LABELS: Record<string, string> = {
  low_value:  "Low Value",
  mid_value:  "Mid Value",
  high_value: "High Value",
  top_value:  "Top Value",
};
