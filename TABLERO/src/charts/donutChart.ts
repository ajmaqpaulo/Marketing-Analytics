/**
 * Donut chart — customer segment distribution.
 */

import { select, arc as d3Arc, pie as d3Pie } from "d3";
import type { PieArcDatum } from "d3";
import { tooltip } from "../components/tooltip";
import { segmentColor } from "../utils/colors";
import { fmtInt, fmtPct1, SEGMENT_LABELS } from "../utils/format";

export interface DonutSlice {
  key: string;
  label: string;
  count: number;
}

export function renderDonutChart(
  container: HTMLElement,
  data: DonutSlice[],
): void {
  container.innerHTML = "";

  const width  = container.clientWidth  || 260;
  // Bajo este lienzo va ademas la leyenda, unos 40px de HTML, asi que
  // el alto de la tarjeta es este mas esos 40. El numero esta calibrado
  // contra la grafica de campanas de al lado: las dos tarjetas tienen
  // que medir lo mismo o la diferencia sale como blanco bajo la mas
  // baja. Medido: 262 aqui -> 288 de tarjeta, los mismos que campanas.
  const height = 262;
  const margin = 20;
  const radius = Math.min(width, height) / 2 - margin;
  const inner  = radius * 0.6;
  const total  = data.reduce((s, d) => s + d.count, 0);

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("class", "chart-svg");

  const g = svg.append("g")
    .attr("transform", `translate(${width / 2},${height / 2})`);

  const pie = d3Pie<DonutSlice>()
    .sort(null)
    .value((d) => d.count);

  const outerArc = d3Arc<PieArcDatum<DonutSlice>>()
    .innerRadius(inner)
    .outerRadius(radius)
    .padAngle(0.025)
    .cornerRadius(3);

  const hoverArc = d3Arc<PieArcDatum<DonutSlice>>()
    .innerRadius(inner)
    .outerRadius(radius + 6)
    .padAngle(0.025)
    .cornerRadius(3);

  const arcs = g.selectAll<SVGPathElement, PieArcDatum<DonutSlice>>("path")
    .data(pie(data))
    .join("path")
    .attr("class", "marcable")
    .attr("d", (d) => outerArc(d))
    .attr("fill", (d) => segmentColor(d.data.key))
    .attr("opacity", 0.9)
    .style("cursor", "pointer")
    .style("transition", "opacity 150ms ease");

  arcs
    .on("mousemove", function(event, d) {
      select(this).attr("d", hoverArc(d)).attr("opacity", 1);
      tooltip.show(
        tooltip.html(SEGMENT_LABELS[d.data.key] ?? d.data.key, [
          ["Clientes", fmtInt(d.data.count)],
          ["Cuota",     fmtPct1(d.data.count / total)],
        ]),
        event.clientX,
        event.clientY,
      );
    })
    .on("mouseleave", function(_, d) {
      select(this).attr("d", outerArc(d)).attr("opacity", 0.9);
      tooltip.hide();
    });

  // Center text
  g.append("text")
    .attr("text-anchor", "middle")
    .attr("dy", "-0.3em")
    .style("font-family", "var(--font-display)")
    .style("font-size", "28px")
    .style("fill", "var(--color-text-primary)")
    .text(fmtInt(total));

  g.append("text")
    .attr("text-anchor", "middle")
    .attr("dy", "1.2em")
    .style("font-family", "var(--font-body)")
    .style("font-size", "11px")
    .style("fill", "var(--color-text-muted)")
    .text("clientes");

  // Legend below
  const legendData = data.filter((d) => d.count > 0);
  const legend = select(container)
    .append("div")
    .attr("class", "legend")
    .style("padding", "0 8px 8px");

  legend.selectAll(".legend-item")
    .data(legendData)
    .join("div")
    .attr("class", "legend-item")
    .html((d) => `
      <span class="legend-swatch" style="background:${segmentColor(d.key)}"></span>
      <span>${SEGMENT_LABELS[d.key] ?? d.key} &nbsp; ${fmtPct1(d.count / total)}</span>
    `);
}
