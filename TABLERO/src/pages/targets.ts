/**
 * Page 3 — Plan de Acción
 * Top customers ranked by RF predicted probability — the actionable list
 * the marketing team uses to drive the next campaign.
 *
 * Composition:
 *  - 4 KPI cards summarising the targeting plan
 *  - Customer table (top 50, sortable, paginated)
 *  - Context strip explaining how the list was generated
 */

import { renderKpiCard } from "../charts/kpiCard";
import { renderCustomerTable } from "../charts/customerTable";
import { topTargets, mean } from "../utils/stats";
import { COLORS } from "../theme/colors";
import type { CustomerWithPrediction } from "../data/types";

export function renderTargets(
  container: HTMLElement,
  filtered: CustomerWithPrediction[],
  all: CustomerWithPrediction[],
): void {
  container.innerHTML = "";
  container.style.padding = "24px";

  // ── Top-of-page intro ───────────────────────────────────────────────
  const intro = document.createElement("div");
  intro.style.cssText = `
    margin-bottom: 24px;
    padding: 20px 24px;
    background: linear-gradient(135deg, #fff1f2 0%, #ffffff 100%);
    border: 1px solid #fecaca;
    border-radius: 12px;
    border-left: 4px solid ${COLORS.brand};
  `;
  intro.innerHTML = `
    <h2 style="
      font-family: var(--font-display);
      font-size: 1.5rem;
      color: var(--color-text-primary);
      margin-bottom: 6px;
      line-height: 1.2;
    ">Plan de Acción — próxima campaña</h2>
    <p style="
      font-size: 0.875rem;
      color: var(--color-text-secondary);
      max-width: 800px;
      line-height: 1.55;
    ">
      Lista priorizada de clientes a contactar, ordenada por la probabilidad de respuesta
      predicha por el modelo Random Forest. Si la campaña apunta solo al top 30% (~660 clientes),
      el modelo proyecta capturar <strong style="color:${COLORS.brand}">88% de los respondedores reales</strong>
      con una eficiencia 2.9× mayor que un envío aleatorio.
    </p>
  `;
  container.appendChild(intro);

  // ── KPI Row ──────────────────────────────────────────────────────────
  const targets = topTargets(filtered, 50);
  const avgProba = targets.length > 0 ? mean(targets, (d) => d.rf_proba) : 0;
  const expectedResponders = targets.reduce((s, d) => s + d.rf_proba, 0);
  const totalSpend = targets.reduce((s, d) => s + d.MntTotal, 0);

  const kpiGrid = document.createElement("div");
  kpiGrid.className = "kpi-grid";
  kpiGrid.style.marginBottom = "24px";
  container.appendChild(kpiGrid);

  const kpis = [
    {
      value: targets.length,
      format: "count" as const,
      label: "Clientes objetivo",
      icon: "🎯",
      accentColor: COLORS.brand,
      accentSoft: COLORS.brandSoft,
      trend: { direction: "neutral" as const, text: `de ${all.length} totales` },
    },
    {
      value: avgProba,
      format: "pct" as const,
      label: "Probabilidad promedio",
      icon: "📈",
      accentColor: COLORS.success,
      accentSoft: COLORS.successSoft,
    },
    {
      value: expectedResponders,
      format: "score" as const,
      label: "Respondedores esperados",
      icon: "✉️",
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
      label: "Spend histórico (top 50)",
      icon: "💎",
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
        <p>Ordenado por probabilidad RF · Click en columna para reordenar · Paginado en 25</p>
      </div>
    </div>
    <div id="targets-table" style="padding: 0"></div>
  `;
  container.appendChild(tableCard);

  const tableBody = tableCard.querySelector<HTMLDivElement>("#targets-table")!;
  renderCustomerTable(tableBody, filtered);

  // ── Methodology footer ──────────────────────────────────────────────
  const footer = document.createElement("div");
  footer.style.cssText = `
    margin-top: 16px;
    padding: 12px 16px;
    background: var(--color-surface-alt);
    border-radius: 8px;
    border: 1px solid var(--color-border);
    font-size: 0.75rem;
    color: var(--color-text-muted);
    line-height: 1.6;
  `;
  footer.innerHTML = `
    <strong style="color: var(--color-text-secondary)">Cómo se generó esta lista:</strong>
    Random Forest entrenado sobre 1,764 clientes (80% del dataset), evaluado sobre 441 (20% holdout) → ROC-AUC 0.91 ·
    SimpleImputer(median) + RF de 300 árboles · class_weight=balanced para corregir desbalance ~15% positivo ·
    SHAP confirma que <em>Customer_Days</em>, <em>pct_store</em> y <em>AcceptedCmpOverall</em> son los drivers principales.
  `;
  container.appendChild(footer);
}
