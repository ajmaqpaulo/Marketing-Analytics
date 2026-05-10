/**
 * Page 2 — Análisis para Equipo Marketing
 * Orchestrates: Beeswarm · Radar · Lift · Feature Bars · Heatmap · Customer Table
 */

import { renderBeeswarm }       from "../charts/beeswarm";
import { renderRadarChart }     from "../charts/radarChart";
import { renderLiftChart }      from "../charts/liftChart";
import { renderFeatureBars }    from "../charts/featureBars";
import { renderHeatmap }        from "../charts/heatmap";
import type { CustomerWithPrediction, FeatureImportance } from "../data/types";

export function renderMarketing(
  container: HTMLElement,
  filtered: CustomerWithPrediction[],
  _all: CustomerWithPrediction[],
  featureImportances: FeatureImportance[],
): void {
  container.innerHTML = "";
  container.style.padding = "24px";

  // ── Row 1: Beeswarm (full width) ────────────────────────────────────
  const beeCard = makeCard(
    "Predicted Response Probability",
    "Each dot = one customer · Y = value tier · X = RF model probability · size = total spend",
  );
  container.appendChild(beeCard.wrapper);
  renderBeeswarm(beeCard.body, filtered);

  // ── Row 2: Radar + Lift ─────────────────────────────────────────────
  const row2 = document.createElement("div");
  row2.className = "chart-grid-2";
  row2.style.marginTop = "16px";
  container.appendChild(row2);

  const radarCard = makeCard("Channel Mix by Segment", "Average channel preference per customer tier");
  row2.appendChild(radarCard.wrapper);
  renderRadarChart(radarCard.body, filtered);

  const liftCard = makeCard("Lift Chart", "How many times better than a random campaign?");
  row2.appendChild(liftCard.wrapper);
  renderLiftChart(liftCard.body, filtered);

  // ── Row 3: Feature importance + Heatmap ─────────────────────────────
  const row3 = document.createElement("div");
  row3.className = "chart-grid-2";
  row3.style.marginTop = "16px";
  container.appendChild(row3);

  const featCard = makeCard(
    "Feature Importance (RF)",
    "Top 15 features by Random Forest mean decrease in impurity",
  );
  row3.appendChild(featCard.wrapper);
  if (featureImportances.length > 0) {
    renderFeatureBars(featCard.body, featureImportances, 15);
  } else {
    featCard.body.innerHTML = `<div class="chart-empty">Run scripts/precompute_predictions.py to load feature importances</div>`;
  }

  const heatCard = makeCard(
    "Education × Income → Response Rate",
    "Which customer profile is most likely to accept a campaign?",
  );
  row3.appendChild(heatCard.wrapper);
  renderHeatmap(heatCard.body, filtered);

  // Note: top-50 customer table moved to dedicated "Plan de Acción" page
}

// ── Helper ─────────────────────────────────────────────────────────────

function makeCard(title: string, subtitle: string) {
  const wrapper = document.createElement("div");
  wrapper.className = "chart-container";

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
  body.style.padding = "0 16px 16px";
  wrapper.appendChild(body);

  return { wrapper, body };
}
