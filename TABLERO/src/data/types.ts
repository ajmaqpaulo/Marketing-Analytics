/**
 * TypeScript interfaces for the iFood Marketing dataset.
 * Matches the 56 columns produced by 02_elt.ipynb (PROCESSED layer).
 */

export interface Customer {
  // Audit columns (added by ETL)
  load_date: string;
  source_file: string;
  record_id: number;
  pipeline_version: string;

  // Raw features
  Income: number;
  Kidhome: number;
  Teenhome: number;
  Recency: number;
  Age: number;
  Customer_Days: number;

  // Spend by category
  MntWines: number;
  MntFruits: number;
  MntMeatProducts: number;
  MntFishProducts: number;
  MntSweetProducts: number;
  MntGoldProds: number;
  MntTotal: number;
  MntRegularProds: number;

  // Channel purchases
  NumDealsPurchases: number;
  NumWebPurchases: number;
  NumCatalogPurchases: number;
  NumStorePurchases: number;
  NumWebVisitsMonth: number;

  // Campaigns
  AcceptedCmp1: number;
  AcceptedCmp2: number;
  AcceptedCmp3: number;
  AcceptedCmp4: number;
  AcceptedCmp5: number;
  AcceptedCmpOverall: number;
  Complain: number;
  Response: number;

  // One-hot marital
  marital_Divorced: number;
  marital_Married: number;
  marital_Single: number;
  marital_Together: number;
  marital_Widow: number;

  // One-hot education (note: column has a space)
  "education_2n Cycle": number;
  education_Basic: number;
  education_Graduation: number;
  education_Master: number;
  education_PhD: number;

  // ELT-derived numeric features
  total_children: number;
  has_partner: number;
  education_level: number;
  acceptance_rate: number;
  pct_web: number;
  pct_store: number;
  pct_catalog: number;
  pct_deals: number;
  rfm_recency: number;
  rfm_frequency: number;
  rfm_monetary: number;
  rfm_score: number;

  // ELT-derived categorical
  age_group: "18-29" | "30-44" | "45-59" | "60+" | "";
  income_bracket: "low" | "mid_low" | "mid_high" | "high" | "";
  customer_segment: "low_value" | "mid_value" | "high_value" | "top_value" | "";

  // Z columns (kept for completeness, zero information)
  Z_CostContact?: number;
  Z_Revenue?: number;
}

/** Customer enriched with model-predicted probabilities from predictions.csv */
export interface CustomerWithPrediction extends Customer {
  lr_proba: number;   // Logistic Regression predicted P(Response=1)
  rf_proba: number;   // Random Forest predicted P(Response=1)
}

/** Active filter state */
export interface Filters {
  segments: Set<Customer["customer_segment"]>;
  educationLevels: Set<number>;
  hasPartner: "all" | "yes" | "no";
  ageGroups: Set<Customer["age_group"]>;
  brushedRange: { x0: number; x1: number; y0: number; y1: number } | null;
}

export const defaultFilters = (): Filters => ({
  segments: new Set(),
  educationLevels: new Set(),
  hasPartner: "all",
  ageGroups: new Set(),
  brushedRange: null,
});

/** Feature importance entry from precomputed data */
export interface FeatureImportance {
  feature: string;
  rf_importance: number;
  lr_coef_abs: number;
}
