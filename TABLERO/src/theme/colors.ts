/**
 * Light corporate palette — iFood Marketing Analytics dashboard.
 *
 * Design direction: "refined analytical"
 *   - Clean whites + warm grays → editorial, breathable
 *   - iFood red as primary accent (brand consistency)
 *   - Corporate blue for secondary actions/links
 *   - Categorical: blue scale (segment tiers) — colorblind-safe
 *   - Diverging: amber → red for heatmap response rates
 */

export const COLORS = {
  // ── Surfaces ──────────────────────────────────────────────────
  bg:           "#f8f9fa",   // page background (warm off-white, not stark)
  surface:      "#ffffff",   // card / panel background
  surfaceAlt:   "#f1f3f5",   // hover state, inactive tab
  surfaceHover: "#e9ecef",   // interactive hover

  // ── Borders ───────────────────────────────────────────────────
  border:       "#dee2e6",
  borderStrong: "#ced4da",

  // ── Typography ────────────────────────────────────────────────
  textPrimary:   "#1a1a2e",  // near-black for headlines
  textSecondary: "#495057",  // body text
  textMuted:     "#868e96",  // captions, labels
  textInverse:   "#ffffff",  // on dark backgrounds

  // ── Brand (iFood red) ─────────────────────────────────────────
  brand:     "#e63946",      // iFood primary red
  brandDark: "#c1121f",      // hover / pressed
  brandSoft: "#fff1f2",      // light tint background

  // ── Corporate blue (actions, links, accent) ───────────────────
  accent:     "#1971c2",
  accentDark: "#1864ab",
  accentSoft: "#e7f5ff",

  // ── Semantic ──────────────────────────────────────────────────
  success: "#2f9e44",
  successSoft: "#ebfbee",
  warning: "#e67700",
  warningSoft: "#fff9db",
  danger:  "#e63946",
  neutral: "#74c0fc",

  // ── Customer Segments (4 tiers — blue scale, colorblind-safe) ─
  segment: {
    top_value:  "#1864ab",   // deep blue   (top tier)
    high_value: "#1c7ed6",   // mid-dark blue
    mid_value:  "#74c0fc",   // light blue
    low_value:  "#dee2e6",   // neutral gray (low engagement)
  } as const,

  // ── Spend categories (small multiples — Tableau 10 subset) ────
  spend: {
    wines:  "#4472c4",  // blue
    fruits: "#ed7d31",  // orange
    meat:   "#c00000",  // red
    fish:   "#4eb3b0",  // teal
    sweets: "#ffc000",  // gold
    gold:   "#9e7bb5",  // purple
  } as const,

  // ── Heatmap diverging (response rate: low → high) ─────────────
  heatmap: {
    low:  "#fff5f5",   // very pale pink
    mid:  "#ff8787",   // medium salmon
    high: "#e63946",   // full iFood red
  } as const,

  // ── Chart elements ────────────────────────────────────────────
  gridLine:  "rgba(0, 0, 0, 0.06)",
  axis:      "#868e96",
  axisLabel: "#495057",

  // ── Campaign bars ─────────────────────────────────────────────
  campaign: {
    accepted: "#e63946",
    baseline: "#dee2e6",
  } as const,
} as const;

export const SEGMENT_ORDER = [
  "low_value", "mid_value", "high_value", "top_value",
] as const;
export type SegmentKey = (typeof SEGMENT_ORDER)[number];

export const EDUCATION_LABELS: Record<number, string> = {
  1: "Basic",
  2: "2n Cycle",
  3: "Graduation",
  4: "Master",
  5: "PhD",
};

export const INCOME_BRACKET_ORDER = [
  "low", "mid_low", "mid_high", "high",
] as const;
export type IncomeBracket = (typeof INCOME_BRACKET_ORDER)[number];
