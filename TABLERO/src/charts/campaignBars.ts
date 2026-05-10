/**
 * Campaign performance — horizontal bar chart showing acceptance rate per campaign.
 */

import { select, scaleLinear, scaleBand, max } from "d3";
import { tooltip } from "../components/tooltip";
import { fmtPct1, fmtInt } from "../utils/format";
import { COLORS } from "../theme/colors";
import type { CampaignStat } from "../utils/stats";

export function renderCampaignBars(container: HTMLElement, data: CampaignStat[]): void {
  container.innerHTML = "";

  const margin = { top: 4, right: 60, bottom: 20, left: 110 };
  const width  = (container.clientWidth  || 380) - margin.left - margin.right;
  const height = data.length * 36;

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const xMax = max(data, (d) => d.rate) ?? 0.2;
  const xScale = scaleLinear().domain([0, Math.max(xMax * 1.15, 0.2)]).range([0, width]);
  const yScale = scaleBand().domain(data.map((d) => d.key)).range([0, height]).padding(0.3);

  // Grid lines
  g.append("g")
    .selectAll("line")
    .data(xScale.ticks(4))
    .join("line")
    .attr("x1", (d) => xScale(d)).attr("x2", (d) => xScale(d))
    .attr("y1", 0).attr("y2", height)
    .attr("stroke", "var(--color-grid)")
    .attr("stroke-width", 1);

  // Bars
  const bars = g.selectAll<SVGRectElement, CampaignStat>("rect")
    .data(data)
    .join("rect")
    .attr("x", 0)
    .attr("y", (d) => yScale(d.key) ?? 0)
    .attr("width", (d) => xScale(d.rate))
    .attr("height", yScale.bandwidth())
    .attr("rx", 3)
    .attr("fill", (d) => d.key === "Response" ? COLORS.brand : "#c5cee0")
    .style("cursor", "pointer")
    .style("transition", "fill 150ms");

  bars
    .on("mousemove", function(event, d) {
      select(this).attr("fill", d.key === "Response" ? COLORS.brandDark : "#a0aec0");
      tooltip.show(
        tooltip.html(d.label, [
          ["Acceptance rate", fmtPct1(d.rate)],
          ["Count", fmtInt(d.count)],
        ]),
        event.clientX, event.clientY,
      );
    })
    .on("mouseleave", function(_, d) {
      select(this).attr("fill", d.key === "Response" ? COLORS.brand : "#c5cee0");
      tooltip.hide();
    });

  // Value labels
  g.selectAll<SVGTextElement, CampaignStat>(".bar-label")
    .data(data)
    .join("text")
    .attr("class", "bar-label")
    .attr("x", (d) => xScale(d.rate) + 6)
    .attr("y", (d) => (yScale(d.key) ?? 0) + yScale.bandwidth() / 2 + 4)
    .style("font-size", "11px")
    .style("font-family", "var(--font-mono)")
    .style("fill", "var(--color-text-secondary)")
    .text((d) => fmtPct1(d.rate));

  // Y axis labels
  g.selectAll<SVGTextElement, CampaignStat>(".y-label")
    .data(data)
    .join("text")
    .attr("class", "y-label")
    .attr("x", -6)
    .attr("y", (d) => (yScale(d.key) ?? 0) + yScale.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .style("font-size", "12px")
    .style("font-family", "var(--font-body)")
    .style("fill", (d) => d.key === "Response" ? COLORS.brand : "var(--color-text-secondary)")
    .style("font-weight", (d) => d.key === "Response" ? "600" : "400")
    .text((d) => d.label);
}
