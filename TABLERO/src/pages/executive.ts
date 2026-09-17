/**
 * Page 1 — Análisis Gerencial
 * Orchestrates: KPIs (4) · Donut · Campaign bars · Scatter brush · Small multiples
 */

import { renderKpiCard } from "../charts/kpiCard";
import { renderDonutChart } from "../charts/donutChart";
import { renderCampaignBars } from "../charts/campaignBars";
import { renderScatterBrushable } from "../charts/scatterBrushable";
import { renderSmallMultiples } from "../charts/smallMultiples";
import { habilitarMarcado, escucharClicFueraDeGraficas } from "../charts/marcado";
import { segmentStats, campaignStats, sum } from "../utils/stats";
import { COLORS } from "../theme/colors";
import { SEGMENT_LABELS } from "../utils/format";
import type { CustomerWithPrediction, Filters } from "../data/types";

export function renderExecutive(
  container: HTMLElement,
  filtered: CustomerWithPrediction[],
  all: CustomerWithPrediction[],
  onFilterChange: (partial: Partial<Filters>) => void,
): void {
  container.innerHTML = "";

  // ── KPI row ──────────────────────────────────────────────────────────

  const kpiGrid = document.createElement("div");
  // Mismo diseno sobrio que el Plan de Accion: sin emoji y con la
  // cifra en la tipografia de texto, no en la serif de display.
  kpiGrid.className = "kpi-grid kpi-grid--sobrio";
  container.appendChild(kpiGrid);

  const totalRevenue = sum(filtered, (d) => d.MntTotal);
  const avgCLV       = filtered.length > 0 ? totalRevenue / filtered.length : 0;
  const respRate     = filtered.length > 0
    ? filtered.filter((d) => d.Response === 1).length / filtered.length
    : 0;
  // avgRecency reserved for future drilldown tile

  const kpis = [
    {
      value: filtered.length,
      format: "count" as const,
      label: "Clientes totales",
      accentColor: COLORS.accent,
      accentSoft: COLORS.accentSoft,
      trend: filtered.length < all.length
        ? { direction: "down" as const, text: `${all.length - filtered.length} fuera del filtro` }
        : undefined,
    },
    {
      value: totalRevenue,
      format: "currency" as const,
      label: "Ingresos totales",
      accentColor: COLORS.success,
      accentSoft: COLORS.successSoft,
    },
    {
      value: respRate,
      format: "pct" as const,
      label: "Respuesta a campañas",
      accentColor: COLORS.brand,
      accentSoft: COLORS.brandSoft,
    },
    {
      value: avgCLV,
      format: "currency" as const,
      label: "Valor medio por cliente",
      accentColor: COLORS.warning,
      accentSoft: COLORS.warningSoft,
    },
  ];

  for (const kpi of kpis) {
    const el = document.createElement("div");
    kpiGrid.appendChild(el);
    renderKpiCard(el, kpi);
  }

  // ── Row 2: Donut + Campaign bars ────────────────────────────────────

  const row2 = document.createElement("div");
  row2.className = "chart-grid-2";
  container.appendChild(row2);

  // Donut
  const donutCard = makeChartCard("Segmentos de cliente", "Distribución por nivel de valor");
  row2.appendChild(donutCard.wrapper);
  const segData = segmentStats(filtered);
  renderDonutChart(donutCard.body, segData.map((s) => ({
    key:   s.segment,
    label: SEGMENT_LABELS[s.segment] ?? s.segment,
    count: s.count,
  })));

  // Campaign bars
  const cmpCard = makeChartCard("Rendimiento por campaña", "Tasa de aceptación de cada campaña");
  row2.appendChild(cmpCard.wrapper);
  renderCampaignBars(cmpCard.body, campaignStats(filtered));

  // ── Row 3: Scatter brush (full width) ───────────────────────────────

  const scatterCard = makeChartCard(
    "Ingreso frente a gasto total",
    "Arrastrá para filtrar todas las gráficas · en rojo, los que respondieron · clic dentro para volver",
    true,
  );
  container.appendChild(scatterCard.wrapper);
  renderScatterBrushable(scatterCard.body, filtered, onFilterChange);

  // ── Row 4: Small multiples (full width) ─────────────────────────────

  const smCard = makeChartCard(
    "Gasto por categoría",
    "Gasto medio por cliente, agrupado por segmento",
    true,
  );
  container.appendChild(smCard.wrapper);
  renderSmallMultiples(smCard.body, filtered);

  // ── Marcado ─────────────────────────────────────────────────
  // Se pulsa una parte y esa queda encendida mientras el resto de SU
  // grafica se apaga; un clic fuera lo apaga todo.
  //
  // El dispersograma queda fuera a proposito: lleva un brush encima
  // -se arrastra para filtrar TODAS las graficas de la pagina- y ese
  // rectangulo invisible se come los clics. Si le pusiera marcado,
  // romperia el filtro, que hace mucho mas que marcar.
  [donutCard, cmpCard, smCard].forEach((c) => habilitarMarcado(c.body));
  escucharClicFueraDeGraficas();
}

// ── Helper ─────────────────────────────────────────────────────────────

function makeChartCard(title: string, subtitle: string, fullWidth = false) {
  const wrapper = document.createElement("div");
  wrapper.className = `chart-container${fullWidth ? " chart-full" : ""}`;

  const head = document.createElement("div");
  head.className = "chart-head";
  head.innerHTML = `
    <div class="chart-head-left">
      <h3>${title}</h3>
      <p>${subtitle}</p>
    </div>
  `;
  wrapper.appendChild(head);

  const body = document.createElement("div");
  body.className = "chart-body";
  body.style.padding = "0 16px 16px";
  wrapper.appendChild(body);

  return { wrapper, body };
}
