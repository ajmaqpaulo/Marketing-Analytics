/**
 * Page 1 — Análisis Gerencial
 * Orchestrates: KPIs (4) · Donut · Campaign bars · Scatter brush · Small multiples
 */

import { renderKpiCard } from "../charts/kpiCard";
import { renderDonutChart } from "../charts/donutChart";
import { renderCampaignBars } from "../charts/campaignBars";
import { renderScatterBrushable } from "../charts/scatterBrushable";
import { renderSmallMultiples } from "../charts/smallMultiples";
import { segmentStats, campaignStats, sum } from "../utils/stats";
import { COLORS } from "../theme/colors";
import { SEGMENT_LABELS } from "../utils/format";
import type { CustomerWithPrediction, Filters } from "../data/types";

export function renderExecutive(
  container: HTMLElement,
  filtered: CustomerWithPrediction[],
  all: CustomerWithPrediction[],
  onFilterChange: (partial: Partial<Filters>) => void,
): void {
  container.innerHTML = "";

  // ── KPI row ──────────────────────────────────────────────────────────

  const kpiGrid = document.createElement("div");
  kpiGrid.className = "kpi-grid";
  container.appendChild(kpiGrid);

  const totalRevenue = sum(filtered, (d) => d.MntTotal);
  const avgCLV       = filtered.length > 0 ? totalRevenue / filtered.length : 0;
  const respRate     = filtered.length > 0
    ? filtered.filter((d) => d.Response === 1).length / filtered.length
    : 0;
  // avgRecency reserved for future drilldown tile

  const kpis = [
    {
      value: filtered.length,
      format: "count" as const,
      label: "Total Customers",
      icon: "👥",
      accentColor: COLORS.accent,
      accentSoft: COLORS.accentSoft,
      trend: filtered.length < all.length
        ? { direction: "down" as const, text: `${all.length - filtered.length} filtered out` }
        : undefined,
    },
    {
      value: totalRevenue,
      format: "currency" as const,
      label: "Total Revenue",
      icon: "💰",
      accentColor: COLORS.success,
      accentSoft: COLORS.successSoft,
    },
    {
      value: respRate,
      format: "pct" as const,
      label: "Campaign Response",
      icon: "📣",
      accentColor: COLORS.brand,
      accentSoft: COLORS.brandSoft,
    },
    {
      value: avgCLV,
      format: "currency" as const,
      label: "Avg. Customer Value",
      icon: "⭐",
      accentColor: COLORS.warning,
      accentSoft: COLORS.warningSoft,
    },
  ];

  for (const kpi of kpis) {
    const el = document.createElement("div");
    kpiGrid.appendChild(el);
    renderKpiCard(el, kpi);
  }

  // ── Row 2: Donut + Campaign bars ────────────────────────────────────

  const row2 = document.createElement("div");
  row2.className = "chart-grid-2";
  container.appendChild(row2);

  // Donut
  const donutCard = makeChartCard("Customer Segments", "Distribution by value tier");
  row2.appendChild(donutCard.wrapper);
  const segData = segmentStats(filtered);
  renderDonutChart(donutCard.body, segData.map((s) => ({
    key:   s.segment,
    label: SEGMENT_LABELS[s.segment] ?? s.segment,
    count: s.count,
  })));

  // Campaign bars
  const cmpCard = makeChartCard("Campaign Performance", "Acceptance rate by campaign");
  row2.appendChild(cmpCard.wrapper);
  renderCampaignBars(cmpCard.body, campaignStats(filtered));

  // ── Row 3: Scatter brush (full width) ───────────────────────────────

  const scatterCard = makeChartCard(
    "Income vs Total Spend",
    "Drag to filter all charts · Green = responded · Click inside to reset",
    true,
  );
  container.appendChild(scatterCard.wrapper);
  renderScatterBrushable(scatterCard.body, filtered, onFilterChange);

  // ── Row 4: Small multiples (full width) ─────────────────────────────

  const smCard = makeChartCard(
    "Spend by Category",
    "Average spend per customer, grouped by segment",
    true,
  );
  container.appendChild(smCard.wrapper);
  renderSmallMultiples(smCard.body, filtered);
}

// ── Helper ─────────────────────────────────────────────────────────────

function makeChartCard(title: string, subtitle: string, fullWidth = false) {
  const wrapper = document.createElement("div");
  wrapper.className = `chart-container${fullWidth ? " chart-full" : ""}`;

  const head = document.createElement("div");
  head.className = "chart-head";
  head.innerHTML = `
    <div class="chart-head-left">
      <h3>${title}</h3>
      <p>${subtitle}</p>
    </div>
  `;
  wrapper.appendChild(head);

  const body = document.createElement("div");
  body.className = "chart-body";
  body.style.padding = "0 16px 16px";
  wrapper.appendChild(body);

  return { wrapper, body };
}
