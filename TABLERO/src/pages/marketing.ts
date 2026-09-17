/**
 * Page 2 — Análisis para Equipo Marketing
 * Orchestrates: Beeswarm · Radar · Lift · Feature Bars · Heatmap · Customer Table
 */

import { renderBeeswarm }       from "../charts/beeswarm";
import { renderRadarChart }     from "../charts/radarChart";
import { renderLiftChart }      from "../charts/liftChart";
import { renderFeatureBars, altoFeatureBars } from "../charts/featureBars";
import { renderHeatmap }        from "../charts/heatmap";
import { habilitarMarcado, escucharClicFueraDeGraficas } from "../charts/marcado";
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
    "Probabilidad de respuesta predicha",
    "Cada punto es un cliente · vertical: nivel de valor · horizontal: probabilidad · tamaño: gasto total",
  );
  container.appendChild(beeCard.wrapper);
  renderBeeswarm(beeCard.body, filtered);

  // ── Row 2: Radar + Lift ─────────────────────────────────────────────
  const row2 = document.createElement("div");
  row2.className = "chart-grid-2";
  row2.style.marginTop = "16px";
  container.appendChild(row2);

  const radarCard = makeCard("Mezcla de canales por segmento", "Preferencia media de canal en cada nivel de cliente");
  row2.appendChild(radarCard.wrapper);
  renderRadarChart(radarCard.body, filtered);

  // El mapa de calor sube aquí, al lado del radar: las dos responden a
  // "quién es este cliente", así que se leen juntas. La curva de lift
  // baja a la fila de abajo, con el peso de las variables: esas dos
  // hablan del modelo, no del cliente.
  const heatCard = makeCard(
    "Estudios × ingreso → tasa de respuesta",
    "¿Qué perfil de cliente acepta más una campaña?",
  );
  row2.appendChild(heatCard.wrapper);
  renderHeatmap(heatCard.body, filtered);

  // ── Row 3: Feature importance + Heatmap ─────────────────────────────
  const row3 = document.createElement("div");
  row3.className = "chart-grid-2";
  row3.style.marginTop = "16px";
  container.appendChild(row3);

  // Las dos de esta fila comparten alto. El numero sale de las barras,
  // que es la que lo tiene fijado por cuantas variables muestra; la
  // curva de lift se adapta a ella y no al reves.
  const VARIABLES = 15;
  const ALTO_FILA = altoFeatureBars(VARIABLES);

  const featCard = makeCard(
    "Peso de cada variable (Random Forest)",
    `Las ${VARIABLES} variables que más pesan en el modelo`,
  );
  row3.appendChild(featCard.wrapper);
  if (featureImportances.length > 0) {
    renderFeatureBars(featCard.body, featureImportances, VARIABLES);
  } else {
    featCard.body.innerHTML = `<div class="chart-empty">Faltan los pesos del modelo: hay que correr scripts/precompute_predictions.py</div>`;
  }

  const liftCard = makeCard("Curva de lift", "¿Cuántas veces mejor que una campaña al azar?");
  row3.appendChild(liftCard.wrapper);
  renderLiftChart(liftCard.body, filtered, ALTO_FILA);

  // ── Marcado ──────────────────────────────────────────────────────────
  // Las cinco se pueden pulsar: la parte marcada queda encendida y el
  // resto de SU gráfica se apaga. Se enciende al final, cuando ya están
  // todas dibujadas, y cada una lleva su propio marcado.
  [beeCard, radarCard, heatCard, featCard, liftCard]
    .forEach((c) => habilitarMarcado(c.body));
  escucharClicFueraDeGraficas();

  // Nota: la tabla de los 50 vive en su propia página, "Plan de Acción"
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
