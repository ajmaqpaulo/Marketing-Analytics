import { chartWidth } from '../mobile';
/**
 * Lift chart — LR (blue) and RF (red) overlaid.
 * X: % of customers targeted (0-100)
 * Y: lift = recall / (% targeted) vs random baseline
 */

import { select, scaleLinear, line, curveMonotoneX, axisBottom, axisLeft } from "d3";
import { COLORS } from "../theme/colors";
import { computeLift } from "../utils/stats";
import type { CustomerWithPrediction } from "../data/types";

/**
 * @param alto Alto del lienzo. La pagina le pasa el mismo que mide la
 *   grafica de al lado, para que las dos tarjetas de la fila queden a
 *   la par: si esta es mas baja, la diferencia sale como un hueco en
 *   blanco debajo. Por defecto, el alto con el que se dibujaba antes.
 */
export function renderLiftChart(
  container: HTMLElement,
  data: CustomerWithPrediction[],
  alto = 280,
): void {
  container.innerHTML = "";

  const margin = { top: 16, right: 24, bottom: 44, left: 48 };
  const totalW = chartWidth(container, 400);
  const totalH = alto;
  const width  = totalW - margin.left - margin.right;
  const height = totalH - margin.top - margin.bottom;

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${totalW} ${totalH}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const lrLabels = data.map((d) => d.Response);
  const lrProbas = data.map((d) => d.lr_proba);
  const rfProbas = data.map((d) => d.rf_proba);

  const lrLift = computeLift(lrLabels, lrProbas);
  const rfLift = computeLift(lrLabels, rfProbas);

  const xScale = scaleLinear().domain([0, 100]).range([0, width]);
  const yMax   = Math.max(
    ...[...lrLift, ...rfLift].map((p) => p.lift),
    2,
  );
  const yScale = scaleLinear().domain([0, Math.min(yMax * 1.05, 12)]).range([height, 0]).nice();

  // Grid
  g.append("g").attr("class", "grid")
    .call(axisLeft(yScale).tickSize(-width).tickFormat(() => ""))
    .select(".domain").remove();

  // Reference line at lift=1 (random)
  g.append("line")
    .attr("x1", 0).attr("x2", width)
    .attr("y1", yScale(1)).attr("y2", yScale(1))
    .attr("stroke", "var(--color-border-strong)")
    .attr("stroke-dasharray", "4 3")
    .attr("stroke-width", 1);

  g.append("text")
    .attr("x", 4).attr("y", yScale(1) - 4)
    .style("font-size", "10px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)").text("Campaña al azar");

  // Vertical guide lines at 10/20/30%
  [10, 20, 30].forEach((pct) => {
    g.append("line")
      .attr("x1", xScale(pct)).attr("x2", xScale(pct))
      .attr("y1", 0).attr("y2", height)
      .attr("stroke", "var(--color-border)")
      .attr("stroke-dasharray", "2 3")
      .attr("stroke-width", 1);
  });

  // Line generator
  const lineGen = (pts: { pct: number; lift: number }[]) =>
    line<{ pct: number; lift: number }>()
      .x((d) => xScale(d.pct))
      .y((d) => yScale(d.lift))
      .curve(curveMonotoneX)(pts) ?? "";

  // LR line
  g.append("path")
    .attr("class", "marcable")
    .attr("d", lineGen(lrLift))
    .attr("fill", "none")
    .attr("stroke", COLORS.accent)
    .attr("stroke-width", 2.5)
    .attr("stroke-dasharray", "6 3");

  // RF line
  g.append("path")
    .attr("class", "marcable")
    .attr("d", lineGen(rfLift))
    .attr("fill", "none")
    .attr("stroke", COLORS.brand)
    .attr("stroke-width", 2.5);

  // Axes
  g.append("g").attr("class", "axis")
    .attr("transform", `translate(0,${height})`)
    .call(axisBottom(xScale).ticks(10).tickFormat((d) => `${d}%`));

  g.append("g").attr("class", "axis")
    .call(axisLeft(yScale).ticks(5).tickFormat((d) => `${d}×`));

  // Axis labels
  g.append("text")
    .attr("x", width / 2).attr("y", height + 40)
    .attr("text-anchor", "middle")
    .style("font-size", "11px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("% de clientes contactados");

  g.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2).attr("y", -36)
    .attr("text-anchor", "middle")
    .style("font-size", "11px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Mejora sobre el azar");

  // Legend
  const leg = svg.append("g").attr("transform", `translate(${margin.left + width - 120},${margin.top + 8})`);
  [{ color: COLORS.brand, dash: "", label: "Random Forest" },
   { color: COLORS.accent, dash: "6 3", label: "Modelo de control" }].forEach(({ color, dash, label }, i) => {
    leg.append("line")
      .attr("x1", 0).attr("y1", i * 16 + 5).attr("x2", 20).attr("y2", i * 16 + 5)
      .attr("stroke", color).attr("stroke-width", 2.5)
      .attr("stroke-dasharray", dash || "none");
    leg.append("text")
      .attr("x", 24).attr("y", i * 16 + 9)
      .style("font-size", "10px").style("fill", "var(--color-text-muted)")
      .style("font-family", "var(--font-body)").text(label);
  });
}
