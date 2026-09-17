import { chartWidth } from '../mobile';
/**
 * Heatmap — education level × income bracket → response rate.
 * Rows: education levels 1-5, Cols: income brackets.
 * Cell color: sequential from low-response (pale) to high-response (brand red).
 */

import { select } from "d3";
import { tooltip } from "../components/tooltip";
import { heatmapScale, heatmapTextColor } from "../utils/colors";
import { fmtPct1, fmtInt } from "../utils/format";
import { INCOME_BRACKET_ORDER } from "../theme/colors";
import { heatmapData } from "../utils/stats";
import type { CustomerWithPrediction } from "../data/types";

const EDU_LABELS: Record<number, string> = {
  1: "Básico",
  2: "2º ciclo",
  3: "Grado",
  4: "Máster",
  5: "Doctorado",
};

const BRACKET_LABELS: Record<string, string> = {
  low:      "Bajo",
  mid_low:  "Medio bajo",
  mid_high: "Medio alto",
  high:     "Alto",
};

export function renderHeatmap(container: HTMLElement, data: CustomerWithPrediction[]): void {
  container.innerHTML = "";

  const eduLevels = [1, 2, 3, 4, 5];
  const brackets  = INCOME_BRACKET_ORDER;

  const margin = { top: 30, right: 90, bottom: 48, left: 80 };
  const cellW  = Math.min(72, (chartWidth(container, 480) - margin.left - margin.right) / brackets.length);
  const cellH  = 44;
  const width  = brackets.length * cellW;
  const height = eduLevels.length * cellH;
  const totalW = width + margin.left + margin.right;
  const totalH = height + margin.top + margin.bottom;

  const cells = heatmapData(data);

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${totalW} ${totalH}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  // Column headers (income brackets)
  brackets.forEach((br, i) => {
    g.append("text")
      .attr("x", i * cellW + cellW / 2)
      .attr("y", -10)
      .attr("text-anchor", "middle")
      .style("font-size", "10px")
      .style("font-family", "var(--font-body)")
      .style("fill", "var(--color-text-muted)")
      .text(BRACKET_LABELS[br] ?? br);
  });

  // Row labels (education levels)
  eduLevels.forEach((edu, i) => {
    g.append("text")
      .attr("x", -8)
      .attr("y", i * cellH + cellH / 2 + 4)
      .attr("text-anchor", "end")
      .style("font-size", "11px")
      .style("font-family", "var(--font-body)")
      .style("fill", "var(--color-text-secondary)")
      .text(EDU_LABELS[edu] ?? String(edu));
  });

  // Cells
  cells.forEach((cell) => {
    const xi = brackets.indexOf(cell.bracket as typeof brackets[number]);
    const yi = eduLevels.indexOf(cell.edu);
    if (xi < 0 || yi < 0) return;

    const x = xi * cellW;
    const y = yi * cellH;
    const fill = cell.count > 0 ? heatmapScale(cell.responseRate) : "#f8f9fa";
    const textColor = cell.count > 0 ? heatmapTextColor(cell.responseRate) : "var(--color-text-muted)";

    // Solo se puede marcar una celda con datos: encender un "n=0"
    // no separa nada de nada.
    const cellG = g.append("g")
      .attr("class", cell.count > 0 ? "marcable" : "")
      .attr("transform", `translate(${x},${y})`)
      .style("cursor", "pointer");

    cellG.append("rect")
      .attr("width", cellW - 2).attr("height", cellH - 2)
      .attr("rx", 4)
      .attr("fill", fill)
      .attr("stroke", "white")
      .attr("stroke-width", 2)
      .style("transition", "opacity 150ms");

    // Response rate
    cellG.append("text")
      .attr("x", (cellW - 2) / 2).attr("y", cellH * 0.42)
      .attr("text-anchor", "middle")
      .style("font-size", "13px")
      .style("font-weight", "600")
      .style("font-family", "var(--font-body)")
      .style("fill", textColor)
      .text(cell.count > 0 ? fmtPct1(cell.responseRate) : "—");

    // Count (smaller)
    cellG.append("text")
      .attr("x", (cellW - 2) / 2).attr("y", cellH * 0.75)
      .attr("text-anchor", "middle")
      .style("font-size", "9px")
      .style("font-family", "var(--font-mono)")
      .style("fill", textColor)
      .style("opacity", "0.7")
      .text(`n=${fmtInt(cell.count)}`);

    cellG
      .on("mousemove", function(event) {
        g.selectAll("rect").attr("stroke", "white");
        cellG.select("rect").attr("stroke", "var(--color-text-primary)");
        tooltip.show(
          tooltip.html(`${EDU_LABELS[cell.edu] ?? cell.edu} · ${BRACKET_LABELS[cell.bracket] ?? cell.bracket} Income`, [
            ["Tasa de respuesta", fmtPct1(cell.responseRate)],
            ["Clientes",     fmtInt(cell.count)],
          ]),
          event.clientX, event.clientY,
        );
      })
      .on("mouseleave", function() {
        cellG.select("rect").attr("stroke", "white");
        tooltip.hide();
      });
  });

  // X axis label
  g.append("text")
    .attr("x", width / 2).attr("y", height + 40)
    .attr("text-anchor", "middle")
    .style("font-size", "11px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    .text("Tramo de ingreso");

  // Colorbar (legend)
  const barW = 80;
  const barH = 10;
  const barX = width + 12;
  const barY = 0;

  const defs = svg.append("defs");
  const grad = defs.append("linearGradient").attr("id", "heatmap-grad");
  [0, 0.25, 0.5, 0.75, 1].forEach((t) => {
    grad.append("stop")
      .attr("offset", `${t * 100}%`)
      .attr("stop-color", heatmapScale(t * 0.4));
  });

  const barG = g.append("g").attr("transform", `translate(${barX},${barY})`);
  barG.append("rect")
    .attr("width", barW).attr("height", barH)
    .attr("rx", 3)
    .attr("fill", "url(#heatmap-grad)");

  barG.append("text").attr("x", 0).attr("y", barH + 12)
    .style("font-size", "9px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-mono)").text("0%");
  barG.append("text").attr("x", barW).attr("y", barH + 12)
    .attr("text-anchor", "end")
    .style("font-size", "9px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-mono)").text("40%+");
  barG.append("text").attr("x", barW / 2).attr("y", -4)
    .attr("text-anchor", "middle")
    .style("font-size", "9px").style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)").text("Tasa de respuesta");
}
