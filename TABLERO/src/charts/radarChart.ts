/**
 * Radar / spider chart — channel mix per customer segment.
 * 4 axes: pct_web, pct_store, pct_catalog, pct_deals.
 * 4 polygons, one per segment.
 */

import { select, scaleLinear, mean } from "d3";
import { tooltip } from "../components/tooltip";
import { segmentColor } from "../utils/colors";
import { fmtPct1, SEGMENT_LABELS, CHANNEL_LABELS } from "../utils/format";
import { SEGMENT_ORDER } from "../theme/colors";
import type { CustomerWithPrediction } from "../data/types";

const CHANNELS = ["pct_web", "pct_store", "pct_catalog", "pct_deals"] as const;

export function renderRadarChart(container: HTMLElement, data: CustomerWithPrediction[]): void {
  container.innerHTML = "";

  const size   = Math.min(container.clientWidth || 300, 320);
  const margin = 50;
  const radius = size / 2 - margin;
  const levels = 5;
  const angleSlice = (Math.PI * 2) / CHANNELS.length;

  // `radar-svg` limita su ancho por CSS. El radar es cuadrado, asi que
  // estirado al ancho de la tarjeta sale tan alto como ancho -544px
  // medidos- mientras que el mapa de calor de al lado mide 354: esos
  // 190px de diferencia eran el hueco en blanco bajo el mapa. Acotado,
  // las dos tarjetas de la fila quedan a la par.
  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${size} ${size}`)
    .attr("class", "chart-svg radar-svg");

  const g = svg.append("g").attr("transform", `translate(${size / 2},${size / 2})`);

  const rScale = scaleLinear().domain([0, 0.6]).range([0, radius]).clamp(true);

  // Concentric grid circles
  for (let lvl = 1; lvl <= levels; lvl++) {
    g.append("circle")
      .attr("class", "radar-grid")
      .attr("r", radius * (lvl / levels));

    g.append("text")
      .attr("x", 4)
      .attr("y", -radius * (lvl / levels) + 3)
      .style("font-size", "8px")
      .style("fill", "var(--color-text-muted)")
      .style("font-family", "var(--font-mono)")
      .text(((lvl / levels) * 60).toFixed(0) + "%");
  }

  // Axis lines
  CHANNELS.forEach((_, i) => {
    const angle = angleSlice * i - Math.PI / 2;
    g.append("line")
      .attr("class", "radar-axis")
      .attr("x1", 0).attr("y1", 0)
      .attr("x2", radius * Math.cos(angle))
      .attr("y2", radius * Math.sin(angle));
  });

  // Axis labels
  CHANNELS.forEach((ch, i) => {
    const angle  = angleSlice * i - Math.PI / 2;
    const labelR = radius + 18;
    g.append("text")
      .attr("class", "radar-label")
      .attr("x", labelR * Math.cos(angle))
      .attr("y", labelR * Math.sin(angle) + 4)
      .attr("text-anchor", Math.cos(angle) > 0.1 ? "start" : Math.cos(angle) < -0.1 ? "end" : "middle")
      .text(CHANNEL_LABELS[ch] ?? ch);
  });

  // One polygon per segment
  SEGMENT_ORDER.forEach((seg) => {
    const group = data.filter((d) => d.customer_segment === seg);
    if (group.length === 0) return;

    const vals = CHANNELS.map((ch) => mean(group, (d) => d[ch as keyof typeof d] as number) ?? 0);

    // Build path manually (polar coords)
    const points = CHANNELS.map((_, i) => {
      const angle = angleSlice * i - Math.PI / 2;
      const r = rScale(vals[i]);
      return [r * Math.cos(angle), r * Math.sin(angle)] as [number, number];
    });
    points.push(points[0]); // close

    const pathData = "M " + points.map((p) => p.join(",")).join(" L ");

    const poly = g.append("path")
      .attr("class", "marcable")
      .attr("d", pathData + " Z")
      .attr("fill", segmentColor(seg))
      .attr("fill-opacity", 0.18)
      .attr("stroke", segmentColor(seg))
      .attr("stroke-width", 2)
      .style("cursor", "pointer")
      .style("transition", "fill-opacity 150ms");

    poly
      .on("mousemove", function(event) {
        select(this).attr("fill-opacity", 0.4);
        tooltip.show(
          tooltip.html(SEGMENT_LABELS[seg] ?? seg, [
            [CHANNEL_LABELS["pct_web"],     fmtPct1(vals[0])],
            [CHANNEL_LABELS["pct_store"],   fmtPct1(vals[1])],
            [CHANNEL_LABELS["pct_catalog"], fmtPct1(vals[2])],
            [CHANNEL_LABELS["pct_deals"],   fmtPct1(vals[3])],
          ]),
          event.clientX, event.clientY,
        );
      })
      .on("mouseleave", function() {
        select(this).attr("fill-opacity", 0.18);
        tooltip.hide();
      });
  });

  // Legend
  const legendG = svg.append("g")
    .attr("transform", `translate(8, ${size - 60})`);

  SEGMENT_ORDER.forEach((seg, i) => {
    const row = legendG.append("g").attr("transform", `translate(0,${i * 14})`);
    row.append("line")
      .attr("x1", 0).attr("y1", 5).attr("x2", 14).attr("y2", 5)
      .attr("stroke", segmentColor(seg)).attr("stroke-width", 2.5);
    row.append("text")
      .attr("x", 18).attr("y", 9)
      .style("font-size", "9px").style("fill", "var(--color-text-muted)")
      .style("font-family", "var(--font-body)")
      .text(SEGMENT_LABELS[seg] ?? seg);
  });
}
