/**
 * Feature importance — horizontal bar chart (top N features by RF importance).
 */

import { select, scaleLinear, scaleBand, max, axisBottom } from "d3";
import { tooltip } from "../components/tooltip";
import { COLORS } from "../theme/colors";
import { fmtImportance } from "../utils/format";
import type { FeatureImportance } from "../data/types";

// Human-readable label overrides for key feature names
const FEATURE_LABEL: Record<string, string> = {
  "Customer_Days":          "Days as Customer",
  "pct_store":              "Store Share",
  "AcceptedCmpOverall":     "Past Acceptances",
  "acceptance_rate":        "Acceptance Rate",
  "rfm_score":              "RFM Score",
  "MntTotal":               "Total Spend",
  "Recency":                "Recency (days)",
  "Income":                 "Income",
  "rfm_monetary":           "RFM Monetary",
  "rfm_recency":            "RFM Recency",
  "pct_web":                "Web Share",
  "pct_catalog":            "Catalog Share",
  "pct_deals":              "Deals Share",
  "NumCatalogPurchases":    "Catalog Purchases",
  "NumWebPurchases":        "Web Purchases",
};

function label(feature: string): string {
  return FEATURE_LABEL[feature] ?? feature.replace(/_/g, " ");
}

export function renderFeatureBars(
  container: HTMLElement,
  data: FeatureImportance[],
  topN = 15,
): void {
  container.innerHTML = "";

  const top = data.slice(0, topN);

  const margin = { top: 4, right: 56, bottom: 12, left: 140 };
  const barH   = 22;
  const height = top.length * barH;
  const totalW = container.clientWidth || 400;
  const width  = totalW - margin.left - margin.right;

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${totalW} ${height + margin.top + margin.bottom}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const xScale = scaleLinear()
    .domain([0, max(top, (d) => d.rf_importance) ?? 0.1])
    .range([0, width]).nice();

  const yScale = scaleBand()
    .domain(top.map((d) => d.feature))
    .range([0, height])
    .padding(0.25);

  // Vertical grid lines
  g.append("g")
    .attr("class", "grid")
    .attr("transform", `translate(0,${height})`)
    .call(axisBottom(xScale).ticks(4).tickSize(-height).tickFormat(() => ""))
    .call((sel) => sel.select(".domain").remove())
    .call((sel) => sel.selectAll("text").remove());

  // Bars — gradient color (lighter at low end, full at high end)
  g.selectAll<SVGRectElement, FeatureImportance>("rect")
    .data(top)
    .join("rect")
    .attr("x", 0)
    .attr("y", (d) => yScale(d.feature) ?? 0)
    .attr("width", (d) => xScale(d.rf_importance))
    .attr("height", yScale.bandwidth())
    .attr("rx", 3)
    .attr("fill", COLORS.accent)
    .attr("opacity", (_, i) => 0.55 + (top.length - i) / top.length * 0.45)
    .style("cursor", "pointer")
    .on("mousemove", function(event, d) {
      select(this).attr("opacity", 1);
      tooltip.show(
        tooltip.html(label(d.feature), [
          ["RF Importance",     fmtImportance(d.rf_importance)],
          ["|LR Coefficient|",  fmtImportance(d.lr_coef_abs)],
        ]),
        event.clientX, event.clientY,
      );
    })
    .on("mouseleave", function(_, d) {
      const i = top.indexOf(d);
      select(this).attr("opacity", 0.55 + (top.length - i) / top.length * 0.45);
      tooltip.hide();
    });

  // Value labels
  g.selectAll<SVGTextElement, FeatureImportance>(".val-label")
    .data(top)
    .join("text")
    .attr("class", "val-label")
    .attr("x", (d) => xScale(d.rf_importance) + 5)
    .attr("y", (d) => (yScale(d.feature) ?? 0) + yScale.bandwidth() / 2 + 4)
    .style("font-size", "10px")
    .style("font-family", "var(--font-mono)")
    .style("fill", "var(--color-text-muted)")
    .text((d) => fmtImportance(d.rf_importance));

  // Feature labels
  g.selectAll<SVGTextElement, FeatureImportance>(".feat-label")
    .data(top)
    .join("text")
    .attr("class", "feat-label")
    .attr("x", -8)
    .attr("y", (d) => (yScale(d.feature) ?? 0) + yScale.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .style("font-size", "11px")
    .style("font-family", "var(--font-body)")
    .style("fill", "var(--color-text-secondary)")
    .text((d) => label(d.feature));
}
