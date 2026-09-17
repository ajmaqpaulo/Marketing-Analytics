import { chartWidth } from '../mobile';
/**
 * Income × Total Spend scatter plot with D3 brush.
 * Brush selection fires onBrush callback that drives linked views.
 */

import {
  select, scaleLinear, axisBottom, axisLeft, brush,
  extent, max,
} from "d3";
import { tooltip } from "../components/tooltip";
import { responseColor } from "../utils/colors";
import { fmtCurrency } from "../utils/format";
import type { CustomerWithPrediction, Filters } from "../data/types";

export function renderScatterBrushable(
  container: HTMLElement,
  data: CustomerWithPrediction[],
  onBrush: (partial: Partial<Filters>) => void,
): void {
  container.innerHTML = "";

  const margin = { top: 16, right: 24, bottom: 40, left: 56 };
  const totalW = chartWidth(container, 800);
  const totalH = 320;
  const width  = totalW - margin.left - margin.right;
  const height = totalH - margin.top - margin.bottom;

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${totalW} ${totalH}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const xExt = extent(data, (d) => d.Income) as [number, number];
  const yMax = max(data, (d) => d.MntTotal) ?? 2000;

  const xScale = scaleLinear().domain([0, xExt[1] * 1.05]).range([0, width]).nice();
  const yScale = scaleLinear().domain([0, yMax * 1.05]).range([height, 0]).nice();

  // Grid
  g.append("g").attr("class", "grid")
    .attr("transform", `translate(0,${height})`)
    .call(axisBottom(xScale).tickSize(-height).tickFormat(() => ""))
    .select(".domain").remove();

  g.append("g").attr("class", "grid")
    .call(axisLeft(yScale).tickSize(-width).tickFormat(() => ""))
    .select(".domain").remove();

  // Axes
  g.append("g").attr("class", "axis")
    .attr("transform", `translate(0,${height})`)
    .call(axisBottom(xScale).ticks(6).tickFormat((d) => fmtCurrency(d as number)));

  g.append("g").attr("class", "axis")
    .call(axisLeft(yScale).ticks(5).tickFormat((d) => fmtCurrency(d as number)));

  // Axis labels
  g.append("text")
    .attr("x", width / 2).attr("y", height + 36)
    .attr("text-anchor", "middle")
    .style("font-size", "11px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Ingreso anual (€)");

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2).attr("y", -44)
    .attr("text-anchor", "middle")
    .style("font-size", "11px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Gasto total (€)");

  // Dots — draw non-responders first, responders on top
  const sorted = [...data].sort((a, b) => a.Response - b.Response);

  const dots = g.selectAll<SVGCircleElement, CustomerWithPrediction>("circle")
    .data(sorted)
    .join("circle")
    .attr("cx", (d) => xScale(d.Income))
    .attr("cy", (d) => yScale(d.MntTotal))
    .attr("r", 3.5)
    .attr("fill", (d) => responseColor(d.Response === 1))
    .attr("opacity", (d) => d.Response === 1 ? 0.7 : 0.35)
    .attr("stroke", (d) => d.Response === 1 ? "rgba(230,57,70,0.4)" : "none")
    .attr("stroke-width", 1)
    .style("cursor", "pointer");

  dots
    .on("mousemove", function(event, d) {
      select(this).attr("opacity", 1).attr("r", 5);
      tooltip.show(
        tooltip.html(`Customer #${d.record_id}`, [
          ["Ingreso",   fmtCurrency(d.Income)],
          ["Gasto",    fmtCurrency(d.MntTotal)],
          ["Respondió", d.Response === 1 ? "Sí" : "No"],
          ["Segmento",  d.customer_segment],
          ["RFM",      String(d.rfm_score)],
        ]),
        event.clientX, event.clientY,
      );
    })
    .on("mouseleave", function(_, d) {
      select(this).attr("opacity", d.Response === 1 ? 0.7 : 0.35).attr("r", 3.5);
      tooltip.hide();
    });

  // Brush
  const br = brush()
    .extent([[0, 0], [width, height]])
    .on("end", (event) => {
      const sel = event.selection as [[number, number], [number, number]] | null;
      if (!sel) {
        onBrush({ brushedRange: null });
      } else {
        const [[x0, y0], [x1, y1]] = sel;
        onBrush({
          brushedRange: {
            x0: xScale.invert(x0),
            x1: xScale.invert(x1),
            y0: yScale.invert(y1), // inverted
            y1: yScale.invert(y0),
          },
        });
      }
    });

  g.append("g").attr("class", "brush").call(br);

  // Legend
  const legendG = svg.append("g")
    .attr("transform", `translate(${margin.left + width - 100}, ${margin.top + 4})`);

  [{ color: "rgba(200,200,210,0.8)", label: "No respondió" },
   { color: "rgba(230,57,70,0.75)", label: "Respondió" }].forEach(({ color, label }, i) => {
    legendG.append("circle").attr("cx", 0).attr("cy", i * 18).attr("r", 5).attr("fill", color);
    legendG.append("text").attr("x", 10).attr("y", i * 18 + 4)
      .style("font-size", "11px").style("fill", "var(--color-text-muted)")
      .style("font-family", "var(--font-body)").text(label);
  });

  // Brush hint
  g.append("text")
    .attr("x", 4).attr("y", -4)
    .style("font-size", "10px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Arrastrá para filtrar · clic para volver");
}
