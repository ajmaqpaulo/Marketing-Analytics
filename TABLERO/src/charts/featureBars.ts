import { chartWidth } from '../mobile';
/**
 * Feature importance — horizontal bar chart (top N features by RF importance).
 */

import { select, scaleLinear, scaleBand, max, axisBottom } from "d3";
import { tooltip } from "../components/tooltip";
import { COLORS } from "../theme/colors";
import { fmtImportance, fmtPeso } from "../utils/format";
import type { FeatureImportance } from "../data/types";

// Human-readable label overrides for key feature names
const FEATURE_LABEL: Record<string, string> = {
  "Customer_Days":          "Antigüedad",
  "pct_store":              "Cuota tienda",
  "AcceptedCmpOverall":     "Campañas aceptadas",
  "acceptance_rate":        "Tasa de aceptación",
  "rfm_score":              "Score RFM",
  "MntTotal":               "Gasto total",
  "Recency":                "Última compra (días)",
  "Income":                 "Ingreso anual",
  "rfm_monetary":           "RFM · monto",
  "rfm_recency":            "RFM · recencia",
  "rfm_frequency":          "RFM · frecuencia",
  "pct_web":                "Cuota web",
  "pct_catalog":            "Cuota catálogo",
  "pct_deals":              "Cuota ofertas",
  "NumCatalogPurchases":    "Compras por catálogo",
  "NumWebPurchases":        "Compras web",
  "NumStorePurchases":      "Compras en tienda",
  "NumDealsPurchases":      "Compras con oferta",
  "NumWebVisitsMonth":      "Visitas al sitio",
  // categorias de gasto: salian con el nombre del dataset
  "MntRegularProds":        "Gasto regular",
  "MntGoldProds":           "Gasto prémium",
  "MntMeatProducts":        "Gasto en carnes",
  "MntFishProducts":        "Gasto en pescados",
  "MntSweetProducts":       "Gasto en dulces",
  "MntFruits":              "Gasto en frutas",
  "MntWines":               "Gasto en vinos",
  "total_children":         "Hijos",
  "has_partner":            "Con pareja",
  "education_level":        "Estudios",
  "Age":                    "Edad",
};

function label(feature: string): string {
  return FEATURE_LABEL[feature] ?? feature.replace(/_/g, " ");
}

/** Alto de cada barra. Lo usa tambien la pagina para que la grafica de
    al lado mida lo mismo. */
export const ALTO_BARRA = 22;

/**
 * Cuanto mide esta grafica con `topN` barras.
 *
 * La exporta para que la curva de lift, que va a su lado, pueda pedir
 * el mismo alto. Antes el lift media 280 y esta 346, y esos 66px de
 * diferencia salian como blanco bajo el lift. Con el numero en un solo
 * sitio, cambiar topN mueve las dos.
 */
export function altoFeatureBars(topN: number): number {
  return topN * ALTO_BARRA + 4 + 12;   // + margenes de arriba y abajo
}

export function renderFeatureBars(
  container: HTMLElement,
  data: FeatureImportance[],
  topN = 15,
): void {
  container.innerHTML = "";

  const top = data.slice(0, topN);

  const margin = { top: 4, right: 56, bottom: 12, left: 140 };
  const barH   = ALTO_BARRA;
  const height = top.length * barH;
  const totalW = chartWidth(container, 400);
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

  // Una fila = un grupo con la barra y sus dos etiquetas.
  //
  // Antes se dibujaban por separado -tres selecciones- y para marcar
  // hace falta que la fila sea UNA cosa: si no, al apagar el resto la
  // barra bajaba pero su nombre y su cifra se quedaban encendidos.
  const filas = g.selectAll<SVGGElement, FeatureImportance>("g.fila")
    .data(top)
    .join("g")
    .attr("class", "fila marcable");

  // Bars — gradient color (lighter at low end, full at high end)
  filas.append("rect")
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
          ["Peso en Random Forest",     fmtPeso(d.rf_importance)],
          ["Coeficiente del modelo de control",  fmtImportance(d.lr_coef_abs)],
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
  filas.append("text")
    .attr("class", "val-label")
    .attr("x", (d) => xScale(d.rf_importance) + 5)
    .attr("y", (d) => (yScale(d.feature) ?? 0) + yScale.bandwidth() / 2 + 4)
    .style("font-size", "10px")
    .style("font-family", "var(--font-mono)")
    .style("fill", "var(--color-text-muted)")
    .text((d) => fmtPeso(d.rf_importance));

  // Feature labels
  filas.append("text")
    .attr("class", "feat-label")
    .attr("x", -8)
    .attr("y", (d) => (yScale(d.feature) ?? 0) + yScale.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .style("font-size", "11px")
    .style("font-family", "var(--font-body)")
    .style("fill", "var(--color-text-secondary)")
    .text((d) => label(d.feature));
}
