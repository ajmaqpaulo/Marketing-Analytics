/**
 * Color utility helpers — mapping data values to visual properties.
 * Works in conjunction with src/theme/colors.ts.
 */

import { scaleSequential, interpolateRgb, scaleOrdinal } from "d3";
import { COLORS } from "../theme/colors";
import type { SegmentKey } from "../theme/colors";

// ── Segment colors ─────────────────────────────────────────────────────

export function segmentColor(segment: string): string {
  return COLORS.segment[segment as SegmentKey] ?? COLORS.neutral;
}

/** Lighter (20% opacity) version of a segment color for fills */
export function segmentColorFill(segment: string): string {
  const hex = segmentColor(segment);
  return hex + "33"; // ~20% opacity in hex
}

// ── Response color (binary) ────────────────────────────────────────────

export function responseColor(responded: boolean): string {
  return responded ? COLORS.brand : COLORS.segment.low_value;
}

// ── Heatmap scale ──────────────────────────────────────────────────────

/** Sequential scale: 0 → low heatmap color, 1 → high heatmap color */
export const heatmapScale = scaleSequential(
  interpolateRgb(COLORS.heatmap.low, COLORS.heatmap.high),
).domain([0, 0.4]); // domain: response rate 0-40% (capped for visual spread)

/** Text color (black or white) for readable contrast on a heatmap cell */
export function heatmapTextColor(responseRate: number): string {
  return responseRate > 0.25 ? "#ffffff" : COLORS.textPrimary;
}

// ── Probability gradient ────────────────────────────────────────────────

/** Color for a predicted probability dot: low (gray) → high (brand red) */
export const probaColorScale = scaleSequential(
  interpolateRgb(COLORS.segment.low_value, COLORS.brand),
).domain([0, 1]);

// ── Spend category ordinal ─────────────────────────────────────────────

export const spendColorScale = scaleOrdinal<string>()
  .domain(Object.keys(COLORS.spend))
  .range(Object.values(COLORS.spend));

// ── Campaign ordinal ────────────────────────────────────────────────────

export const campaignColorScale = scaleOrdinal<string>()
  .domain(["AcceptedCmp1","AcceptedCmp2","AcceptedCmp3","AcceptedCmp4","AcceptedCmp5","Response"])
  .range([
    "#adb5bd","#adb5bd","#adb5bd","#adb5bd","#adb5bd", // earlier campaigns: muted
    COLORS.brand, // final campaign: brand red
  ]);
