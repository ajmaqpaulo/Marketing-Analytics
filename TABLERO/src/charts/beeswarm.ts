import { chartWidth } from '../mobile';
/**
 * Beeswarm chart — predicted response probability, one dot per customer.
 * Uses D3 force simulation to avoid overlapping dots.
 * Y position = customer segment swim lane; X position = predicted probability.
 * Dot size scaled by MntTotal (total spend).
 */

import {
  select, scaleLinear, axisBottom, forceSimulation, forceX, forceY,
  forceCollide, extent, scaleSqrt,
} from "d3";
import { tooltip } from "../components/tooltip";
import { segmentColor } from "../utils/colors";
import { fmtProba, fmtCurrency, SEGMENT_LABELS } from "../utils/format";
import { SEGMENT_ORDER } from "../theme/colors";
import type { CustomerWithPrediction } from "../data/types";

export function renderBeeswarm(
  container: HTMLElement,
  data: CustomerWithPrediction[],
): void {
  container.innerHTML = "";

  const margin = { top: 8, right: 24, bottom: 48, left: 96 };
  const totalW = chartWidth(container, 900);
  const laneH  = 56;
  const height = SEGMENT_ORDER.length * laneH;
  const totalH = height + margin.top + margin.bottom;
  const width  = totalW - margin.left - margin.right;

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${totalW} ${totalH}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const xScale = scaleLinear().domain([0, 1]).range([0, width]);

  const yCenter: Record<string, number> = {};
  SEGMENT_ORDER.forEach((_seg, i) => {
    yCenter[SEGMENT_ORDER[i]] = (i + 0.5) * laneH;
  });

  const spentExt = extent(data, (d) => d.MntTotal) as [number, number];
  const rScale = scaleSqrt().domain(spentExt).range([2, 6]).clamp(true);

  // Lane backgrounds (alternating)
  SEGMENT_ORDER.forEach((_seg, i) => {
    g.append("rect")
      .attr("x", 0).attr("y", i * laneH)
      .attr("width", width).attr("height", laneH)
      .attr("fill", i % 2 === 0 ? "rgba(0,0,0,0.015)" : "transparent");
  });

  // Vertical threshold line at 0.5
  g.append("line")
    .attr("class", "threshold-line")
    .attr("x1", xScale(0.5)).attr("x2", xScale(0.5))
    .attr("y1", 0).attr("y2", height);

  g.append("text")
    .attr("x", xScale(0.5) + 5)
    .attr("y", 12)
    .style("font-size", "10px")
    .style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Umbral 0.5");

  // Lane labels
  SEGMENT_ORDER.forEach((seg) => {
    g.append("text")
      .attr("class", "swim-lane-label")
      .attr("x", -8)
      .attr("y", yCenter[seg] + 4)
      .attr("text-anchor", "end")
      .text(SEGMENT_LABELS[seg] ?? seg);
  });

  // Separator lines
  SEGMENT_ORDER.forEach((_, i) => {
    if (i > 0) {
      g.append("line")
        .attr("x1", 0).attr("x2", width)
        .attr("y1", i * laneH).attr("y2", i * laneH)
        .attr("stroke", "var(--color-border)")
        .attr("stroke-width", 1);
    }
  });

  // Prepare nodes
  interface BeeNode extends CustomerWithPrediction {
    x: number;
    y: number;
  }

  const nodes: BeeNode[] = data.map((d) => ({
    ...d,
    x: xScale(d.rf_proba),
    y: yCenter[d.customer_segment] ?? height / 2,
  }));

  // Force simulation — keeps dots within swim lane, avoids overlapping
  forceSimulation(nodes)
    .force("x", forceX<BeeNode>((d) => xScale(d.rf_proba)).strength(0.9))
    .force("y", forceY<BeeNode>((d) => yCenter[d.customer_segment] ?? 0).strength(0.6))
    .force("collide", forceCollide<BeeNode>((d) => rScale(d.MntTotal) + 0.8))
    .stop()
    .tick(120);

  // Dots
  g.selectAll<SVGCircleElement, BeeNode>("circle")
    .data(nodes)
    .join("circle")
    .attr("class", "marcable")
    .attr("cx", (d) => Math.max(0, Math.min(width, d.x)))
    .attr("cy", (d) => {
      const lane = yCenter[d.customer_segment] ?? 0;
      return Math.max(lane - laneH / 2 + 4, Math.min(lane + laneH / 2 - 4, d.y));
    })
    .attr("r", (d) => rScale(d.MntTotal))
    .attr("fill", (d) => segmentColor(d.customer_segment))
    .attr("opacity", 0.65)
    .attr("stroke", (d) => d.Response === 1 ? "rgba(0,0,0,0.25)" : "none")
    .attr("stroke-width", 1)
    .style("cursor", "pointer")
    .on("mousemove", function(event, d) {
      select(this).attr("opacity", 1).attr("r", rScale(d.MntTotal) + 2);
      tooltip.show(
        tooltip.html(`Cliente #${d.record_id}`, [
          ["Probabilidad", fmtProba(d.rf_proba)],
          ["Probabilidad (control)", fmtProba(d.lr_proba)],
          ["Segmento",   SEGMENT_LABELS[d.customer_segment] ?? d.customer_segment],
          ["Gasto total", fmtCurrency(d.MntTotal)],
          ["Respondió",  d.Response === 1 ? "Sí" : "No"],
          ["Score RFM",  String(d.rfm_score)],
        ]),
        event.clientX, event.clientY,
      );
    })
    .on("mouseleave", function(_, d) {
      select(this).attr("opacity", 0.65).attr("r", rScale(d.MntTotal));
      tooltip.hide();
    });

  // X axis
  g.append("g").attr("class", "axis")
    .attr("transform", `translate(0,${height})`)
    .call(
      axisBottom(xScale)
        .ticks(10)
        .tickFormat((d) => (d as number * 100).toFixed(0) + "%"),
    );

  g.append("text")
    .attr("x", width / 2).attr("y", height + 44)
    .attr("text-anchor", "middle")
    .style("font-size", "11px")
    .style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Predicted Response Probability (Random Forest) · dot size = total spend");
}
