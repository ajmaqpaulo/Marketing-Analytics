/**
 * Data loaders — reads CSVs via d3.csv with typed autoType parsing.
 */

import { csv } from "d3";
import type { Customer, CustomerWithPrediction, FeatureImportance } from "./types";

/** Load the main feature dataset. */
export async function loadCustomers(): Promise<Customer[]> {
  const rows = await csv("/marketing_features.csv");
  return rows.map(parseCustomer);
}

/** Load predictions CSV (precomputed from Python models). */
export async function loadPredictions(): Promise<Map<number, { lr_proba: number; rf_proba: number }>> {
  try {
    const rows = await csv("/predictions.csv");
    const map = new Map<number, { lr_proba: number; rf_proba: number }>();
    for (const row of rows) {
      const id = Number(row["record_id"]);
      map.set(id, {
        lr_proba: Number(row["lr_proba"]),
        rf_proba: Number(row["rf_proba"]),
      });
    }
    return map;
  } catch {
    return new Map();
  }
}

/** Load feature importances (precomputed). */
export async function loadFeatureImportances(): Promise<FeatureImportance[]> {
  try {
    const rows = await csv("/feature_importances.csv");
    return rows.map((r) => ({
      feature:       String(r["feature"] ?? ""),
      rf_importance: Number(r["rf_importance"]),
      lr_coef_abs:   Number(r["lr_coef_abs"]),
    }));
  } catch {
    return [];
  }
}

/** Load all data and join into CustomerWithPrediction[]. */
export async function loadAll(): Promise<CustomerWithPrediction[]> {
  const [customers, predictions] = await Promise.all([
    loadCustomers(),
    loadPredictions(),
  ]);
  return customers.map((c) => {
    const pred = predictions.get(c.record_id);
    return {
      ...c,
      lr_proba: pred?.lr_proba ?? 0.5,
      rf_proba: pred?.rf_proba ?? 0.5,
    };
  });
}

// ── Row parser ─────────────────────────────────────────────────────────

function num(v: string | undefined, fallback = 0): number {
  const n = Number(v);
  return isNaN(n) ? fallback : n;
}

function parseCustomer(r: Record<string, string>): Customer {
  return {
    load_date:        r["load_date"] ?? "",
    source_file:      r["source_file"] ?? "",
    record_id:        num(r["record_id"]),
    pipeline_version: r["pipeline_version"] ?? "",

    Income:           num(r["Income"]),
    Kidhome:          num(r["Kidhome"]),
    Teenhome:         num(r["Teenhome"]),
    Recency:          num(r["Recency"]),
    Age:              num(r["Age"]),
    Customer_Days:    num(r["Customer_Days"]),

    MntWines:        num(r["MntWines"]),
    MntFruits:       num(r["MntFruits"]),
    MntMeatProducts: num(r["MntMeatProducts"]),
    MntFishProducts: num(r["MntFishProducts"]),
    MntSweetProducts:num(r["MntSweetProducts"]),
    MntGoldProds:    num(r["MntGoldProds"]),
    MntTotal:        num(r["MntTotal"]),
    MntRegularProds: num(r["MntRegularProds"]),

    NumDealsPurchases:    num(r["NumDealsPurchases"]),
    NumWebPurchases:      num(r["NumWebPurchases"]),
    NumCatalogPurchases:  num(r["NumCatalogPurchases"]),
    NumStorePurchases:    num(r["NumStorePurchases"]),
    NumWebVisitsMonth:    num(r["NumWebVisitsMonth"]),

    AcceptedCmp1:        num(r["AcceptedCmp1"]),
    AcceptedCmp2:        num(r["AcceptedCmp2"]),
    AcceptedCmp3:        num(r["AcceptedCmp3"]),
    AcceptedCmp4:        num(r["AcceptedCmp4"]),
    AcceptedCmp5:        num(r["AcceptedCmp5"]),
    AcceptedCmpOverall:  num(r["AcceptedCmpOverall"]),
    Complain:            num(r["Complain"]),
    Response:            num(r["Response"]),

    marital_Divorced: num(r["marital_Divorced"]),
    marital_Married:  num(r["marital_Married"]),
    marital_Single:   num(r["marital_Single"]),
    marital_Together: num(r["marital_Together"]),
    marital_Widow:    num(r["marital_Widow"]),

    "education_2n Cycle": num(r["education_2n Cycle"]),
    education_Basic:       num(r["education_Basic"]),
    education_Graduation:  num(r["education_Graduation"]),
    education_Master:      num(r["education_Master"]),
    education_PhD:         num(r["education_PhD"]),

    total_children:  num(r["total_children"]),
    has_partner:     num(r["has_partner"]),
    education_level: num(r["education_level"]),
    acceptance_rate: num(r["acceptance_rate"]),
    pct_web:         num(r["pct_web"]),
    pct_store:       num(r["pct_store"]),
    pct_catalog:     num(r["pct_catalog"]),
    pct_deals:       num(r["pct_deals"]),
    rfm_recency:     num(r["rfm_recency"]),
    rfm_frequency:   num(r["rfm_frequency"]),
    rfm_monetary:    num(r["rfm_monetary"]),
    rfm_score:       num(r["rfm_score"]),

    age_group:        (r["age_group"] ?? "") as Customer["age_group"],
    income_bracket:   (r["income_bracket"] ?? "") as Customer["income_bracket"],
    customer_segment: (r["customer_segment"] ?? "") as Customer["customer_segment"],
  };
}
