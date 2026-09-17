/**
 * Statistical helpers for the dashboard.
 * Lift, RFM, response rate, and data-derivation utilities.
 */

import { sort, ascending } from "d3";
import { CAMPANAS } from "../i18n/es";
import type { Customer, CustomerWithPrediction } from "../data/types";

// ── Canal principal ─────────────────────────────────────────────────────

/**
 * Por donde compra sobre todo este cliente.
 *
 * El dataset guarda tres cuotas -web, tienda, catalogo- y ninguna dice
 * por si sola por donde contactarlo; la que manda, si. En el conjunto
 * reparte 1,481 tienda / 592 web / 132 catalogo.
 *
 * Devuelve la clave del campo, no la etiqueta: traducir es trabajo de
 * i18n/es.ts, no de aqui.
 */
export type ClaveCanal = "pct_store" | "pct_web" | "pct_catalog";

export function canalPrincipal(d: Customer): ClaveCanal {
  const cuotas: Array<[ClaveCanal, number]> = [
    ["pct_store", d.pct_store],
    ["pct_web", d.pct_web],
    ["pct_catalog", d.pct_catalog],
  ];
  // empate: gana tienda, que es el canal mayoritario del conjunto
  return cuotas.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

// ── Response rate ───────────────────────────────────────────────────────

export function responseRate(customers: Customer[]): number {
  if (customers.length === 0) return 0;
  return customers.filter((c) => c.Response === 1).length / customers.length;
}

// ── Mean of a numeric accessor ──────────────────────────────────────────

export function mean<T>(arr: T[], accessor: (d: T) => number): number {
  if (arr.length === 0) return 0;
  return arr.reduce((acc, d) => acc + accessor(d), 0) / arr.length;
}

export function sum<T>(arr: T[], accessor: (d: T) => number): number {
  return arr.reduce((acc, d) => acc + accessor(d), 0);
}

// ── Campaign acceptance rates ────────────────────────────────────────────

export type CampaignStat = { key: string; label: string; rate: number; count: number };

export function campaignStats(customers: Customer[]): CampaignStat[] {
  const cmpKeys = [
    "AcceptedCmp1", "AcceptedCmp2", "AcceptedCmp3",
    "AcceptedCmp4", "AcceptedCmp5", "Response",
  ] as const;

  // Las etiquetas salen de i18n/es.ts. Aqui habia una segunda copia en
  // ingles y era la que ganaba: las barras de la pagina gerencial
  // seguian diciendo "Campaign 1" aunque el diccionario ya estuviera
  // traducido. Dos tablas de lo mismo siempre acaban asi.
  const labels = CAMPANAS;

  return cmpKeys.map((key) => {
    const accepted = customers.filter((c) => (c as any)[key] === 1).length;
    return {
      key,
      label: labels[key],
      rate:  customers.length > 0 ? accepted / customers.length : 0,
      count: accepted,
    };
  });
}

// ── Lift chart computation ───────────────────────────────────────────────

export interface LiftPoint {
  pct: number;   // % targeted (0-100)
  lift: number;  // lift over random
  recall: number;
}

/**
 * Compute lift curve from predicted probabilities.
 * Returns ~100 evenly-spaced points along the targeting spectrum.
 */
export function computeLift(
  trueLabels: number[],
  probabilities: number[],
  steps = 100,
): LiftPoint[] {
  const n = trueLabels.length;
  const totalPos = trueLabels.reduce((a, b) => a + b, 0);
  if (totalPos === 0) return [];

  // Sort by probability descending
  const sorted = sort(
    trueLabels.map((y, i) => ({ y, p: probabilities[i] })),
    (a, b) => ascending(b.p, a.p),
  );

  const points: LiftPoint[] = [];
  let tp = 0;
  for (let k = 1; k <= n; k++) {
    tp += sorted[k - 1].y;
    if (k % Math.ceil(n / steps) === 0 || k === n) {
      const pct = (k / n) * 100;
      const recall = tp / totalPos;
      const lift = recall / (k / n);
      points.push({ pct, lift, recall });
    }
  }
  return points;
}

// ── Segment distribution ─────────────────────────────────────────────────

export interface SegmentStat {
  segment: string;
  count: number;
  pct: number;
  responseRate: number;
}

export function segmentStats(customers: Customer[]): SegmentStat[] {
  const segments = ["low_value", "mid_value", "high_value", "top_value"];
  const total = customers.length;
  return segments.map((seg) => {
    const group = customers.filter((c) => c.customer_segment === seg);
    return {
      segment: seg,
      count: group.length,
      pct: total > 0 ? group.length / total : 0,
      responseRate: responseRate(group),
    };
  });
}

// ── Heatmap: education × income → response rate ───────────────────────

export interface HeatCell {
  edu: number;     // 1-5
  bracket: string;
  count: number;
  responseRate: number;
}

export function heatmapData(customers: Customer[]): HeatCell[] {
  const eduLevels = [1, 2, 3, 4, 5];
  const brackets = ["low", "mid_low", "mid_high", "high"];
  const cells: HeatCell[] = [];
  for (const edu of eduLevels) {
    for (const bracket of brackets) {
      const group = customers.filter(
        (c) => c.education_level === edu && c.income_bracket === bracket,
      );
      cells.push({
        edu,
        bracket,
        count: group.length,
        responseRate: responseRate(group),
      });
    }
  }
  return cells;
}

// ── Top customers to target (by rf_proba desc) ────────────────────────

export function topTargets(
  customers: CustomerWithPrediction[],
  n = 50,
): CustomerWithPrediction[] {
  return sort(customers, (a, b) => ascending(b.rf_proba, a.rf_proba)).slice(0, n);
}
