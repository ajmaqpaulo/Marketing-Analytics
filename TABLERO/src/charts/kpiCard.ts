/**
 * KPI Card — big display number, label, optional trend indicator.
 */

import { fmtKpi, type KpiFormat } from "../utils/format";

export interface KpiConfig {
  value: number;
  format: KpiFormat;
  label: string;
  /** Optional. Left out, the card renders without it — which is what the
      targeting page does: emoji in a business dashboard reads as
      decoration, not as data. */
  icon?: string;
  accentColor: string;   // hex (top border + icon bg)
  accentSoft: string;    // hex (icon background tint)
  trend?: { direction: "up" | "down" | "neutral"; text: string };
}

export function renderKpiCard(container: HTMLElement, config: KpiConfig): void {
  const { value, format, label, icon, accentColor, accentSoft, trend } = config;

  const trendClass = trend?.direction ?? "neutral";
  const trendArrow = trend?.direction === "up" ? "▲" : trend?.direction === "down" ? "▼" : "";

  container.style.setProperty("--kpi-accent",      accentColor);
  container.style.setProperty("--kpi-accent-soft", accentSoft);

  container.className = "kpi-card";
  container.innerHTML = `
    ${icon ? `<div class="kpi-icon">${icon}</div>` : ""}
    <div class="kpi-label">${label}</div>
    <div class="kpi-value">${fmtKpi(value, format)}</div>
    ${trend ? `
      <div class="kpi-trend ${trendClass}">
        <span>${trendArrow}</span>
        <span>${trend.text}</span>
      </div>
    ` : ""}
  `;
}
