/**
 * Page 3 — Plan de Acción
 * Top customers ranked by RF predicted probability — the actionable list
 * the marketing team uses to drive the next campaign.
 *
 * Composition:
 *  - 4 KPI cards summarising the targeting plan
 *  - Customer table (top 50, sortable, paginated)
 *  - Context strip explaining how the list was generated
 *
 * The framing ("why this list exists") used to sit at the top of the
 * page as a coloured block. It now lives behind the info button in the
 * table header: it is read once and then it is in the way. The button
 * pulses so that it does not disappear with it.
 */

import { renderKpiCard } from "../charts/kpiCard";
import { renderCustomerTable, escucharClicFuera } from "../charts/customerTable";
import { botonInfo } from "../components/modal";
import { topTargets, mean } from "../utils/stats";
import { COLORS } from "../theme/colors";
import type { CustomerWithPrediction } from "../data/types";

/** El encuadre de la página. Vive aquí, no en el flujo: lo abre el botón. */
const CONTEXTO = `
  <h2>Plan de Acción — próxima campaña</h2>
  <p>
    Lista priorizada de clientes a contactar, ordenada por la probabilidad de respuesta
    predicha por el modelo Random Forest. Si la campaña apunta solo al top 30% (~660 clientes),
    el modelo proyecta capturar <strong>88% de los respondedores reales</strong>
    con una eficiencia 2.9× mayor que un envío aleatorio.
  </p>
`;

export function renderTargets(
  container: HTMLElement,
  filtered: CustomerWithPrediction[],
  all: CustomerWithPrediction[],
): void {
  container.innerHTML = "";
  container.style.padding = "24px";

  // ── KPI Row ──────────────────────────────────────────────────────────
  const targets = topTargets(filtered, 50);
  const avgProba = targets.length > 0 ? mean(targets, (d) => d.rf_proba) : 0;
  const expectedResponders = targets.reduce((s, d) => s + d.rf_proba, 0);
  const totalSpend = targets.reduce((s, d) => s + d.MntTotal, 0);

  // `kpi-grid--sobrio`: sin emoji y con la cifra en la tipografía de
  // texto, no en la de display. La de display es una serif decorativa y
  // en una cifra de negocio no aporta nada; encima llama la atención por
  // el estilo y no por el dato.
  const kpiGrid = document.createElement("div");
  kpiGrid.className = "kpi-grid kpi-grid--sobrio";
  kpiGrid.style.marginBottom = "24px";
  container.appendChild(kpiGrid);

  const kpis = [
    {
      value: targets.length,
      format: "count" as const,
      label: "Clientes objetivo",
      accentColor: COLORS.brand,
      accentSoft: COLORS.brandSoft,
      trend: { direction: "neutral" as const, text: `de ${all.length} totales` },
    },
    {
      value: avgProba,
      format: "pct" as const,
      label: "Probabilidad promedio",
      accentColor: COLORS.success,
      accentSoft: COLORS.successSoft,
    },
    {
      value: expectedResponders,
      format: "score" as const,
      label: "Respondedores esperados",
      accentColor: COLORS.accent,
      accentSoft: COLORS.accentSoft,
      trend: {
        direction: "up" as const,
        text: `de ${targets.length} contactados`,
      },
    },
    {
      value: totalSpend,
      format: "currency" as const,
      label: "Gasto histórico (top 50)",
      accentColor: COLORS.warning,
      accentSoft: COLORS.warningSoft,
    },
  ];

  for (const kpi of kpis) {
    const el = document.createElement("div");
    kpiGrid.appendChild(el);
    renderKpiCard(el, kpi);
  }

  // ── Table card ───────────────────────────────────────────────────────
  const tableCard = document.createElement("div");
  tableCard.className = "chart-container";
  tableCard.innerHTML = `
    <div class="chart-head">
      <div class="chart-head-left">
        <h3>Listado priorizado — top 50</h3>
        <p>Ordenado por probabilidad · Pulsa una columna para reordenar · Pulsa una fila para marcarla</p>
      </div>
    </div>
    <div id="targets-table" style="padding: 0"></div>
  `;
  container.appendChild(tableCard);

  // El encuadre de la página, en la esquina de la cabecera de la tabla.
  tableCard
    .querySelector<HTMLDivElement>(".chart-head")!
    .appendChild(botonInfo(CONTEXTO, "Por qué existe esta lista"));

  const tableBody = tableCard.querySelector<HTMLDivElement>("#targets-table")!;
  renderCustomerTable(tableBody, filtered);
  escucharClicFuera();

}
