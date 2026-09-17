/**
 * Small multiples — spend by category × customer segment.
 * 6 mini bar charts, one per Mnt* column.
 */

import { select, scaleLinear, scaleBand, max, mean } from "d3";
import { tooltip } from "../components/tooltip";
import { spendColorScale } from "../utils/colors";
import { fmtCurrency, SPEND_LABELS, SEGMENT_LABELS } from "../utils/format";
import { SEGMENT_ORDER } from "../theme/colors";
import type { CustomerWithPrediction } from "../data/types";
import { SEGMENTO_CORTO } from "../i18n/es";

const SPEND_KEYS = [
  "MntWines", "MntFruits", "MntMeatProducts",
  "MntFishProducts", "MntSweetProducts", "MntGoldProds",
] as const;

type SpendKey = typeof SPEND_KEYS[number];

export function renderSmallMultiples(
  container: HTMLElement,
  data: CustomerWithPrediction[],
): void {
  container.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = 'small-multiples';
  grid.style.cssText = `
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
    padding: 4px;
  `;
  container.appendChild(grid);

  for (const key of SPEND_KEYS) {
    const cell = document.createElement("div");
    cell.style.cssText = `
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: 8px;
      padding: 12px 12px 8px;
    `;
    grid.appendChild(cell);

    const title = document.createElement("div");
    title.style.cssText = `
      font-size: 11px;
      font-weight: 600;
      color: var(--color-text-secondary);
      margin-bottom: 8px;
      font-family: var(--font-body);
    `;
    title.textContent = SPEND_LABELS[key];
    cell.appendChild(title);

    renderMiniBar(cell, data, key);
  }
}

function renderMiniBar(
  container: HTMLElement,
  data: CustomerWithPrediction[],
  key: SpendKey,
): void {
  const W = container.clientWidth - 24 || 160;
  const H = 90;
  const marginLeft = 4;
  const marginBottom = 24;
  const innerW = W - marginLeft;
  const innerH = H - marginBottom;

  // Mean spend per segment
  const segData = SEGMENT_ORDER.map((seg) => {
    const group = data.filter((d) => d.customer_segment === seg);
    return {
      segment: seg,
      value: group.length > 0 ? mean(group, (d) => d[key] as number) ?? 0 : 0,
    };
  });

  const yMax = max(segData, (d) => d.value) ?? 1;

  const xScale = scaleBand()
    .domain(SEGMENT_ORDER as unknown as string[])
    .range([0, innerW])
    .padding(0.25);

  const yScale = scaleLinear().domain([0, yMax * 1.1]).range([innerH, 0]);

  const svg = select(container)
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("class", "chart-svg");

  const g = svg.append("g").attr("transform", `translate(${marginLeft},0)`);

  g.selectAll("rect")
    .data(segData)
    .join("rect")
    .attr("class", "marcable")
    .attr("x", (d) => xScale(d.segment) ?? 0)
    .attr("y", (d) => yScale(d.value))
    .attr("width", xScale.bandwidth())
    .attr("height", (d) => innerH - yScale(d.value))
    .attr("fill", spendColorScale(key))
    .attr("opacity", 0.8)
    .attr("rx", 2)
    .style("cursor", "pointer")
    .on("mousemove", function(event, d) {
      select(this).attr("opacity", 1);
      tooltip.show(
        tooltip.html(`${SPEND_LABELS[key]} · ${SEGMENT_LABELS[d.segment] ?? d.segment}`, [
          ["Gasto medio", fmtCurrency(d.value)],
          ["Clientes", String(data.filter((c) => c.customer_segment === d.segment).length)],
        ]),
        event.clientX, event.clientY,
      );
    })
    .on("mouseleave", function() {
      select(this).attr("opacity", 0.8);
      tooltip.hide();
    });

  // Segment labels
  g.selectAll("text.xlabel")
    .data(segData)
    .join("text")
    .attr("class", "xlabel")
    .attr("x", (d) => (xScale(d.segment) ?? 0) + xScale.bandwidth() / 2)
    .attr("y", innerH + 12)
    .attr("text-anchor", "middle")
    .style("font-size", "9px")
    .style("fill", "var(--color-text-muted)")
    .style("font-family", "var(--font-body)")
    // Salian como "low / mid / high / top": el nombre crudo del campo
    // con "_value" recortado. Aqui caben pocas letras, asi que va la
    // version corta del segmento y no la etiqueta entera.
    .text((d) => SEGMENTO_CORTO[d.segment] ?? d.segment);
}
