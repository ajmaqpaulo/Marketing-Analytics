/**
 * Listado priorizado — los 50 clientes a contactar, ordenados por la
 * probabilidad del Random Forest.
 *
 * Las ocho columnas responden tres preguntas y nada más: a quién llamo
 * (ID, segmento, probabilidad), cuándo (antigüedad, última compra) y
 * por dónde (canal). Las otras tres del final —gasto, campañas— son el
 * contexto para el mensaje.
 *
 * Se quitaron: la probabilidad del modelo de control, que sirve para
 * validar y no para llamar; el score RFM, que salía como "545" y así no
 * se entiende; y el ingreso, que ya está dentro del segmento.
 *
 * En HTML y no en SVG: se ordena por columna y se lee con lector de
 * pantalla.
 */

import { sort, ascending, descending } from "d3";
import {
  fmtCurrency, fmtProba, fmtInt, fmtAntiguedad, fmtDias, SEGMENT_LABELS,
} from "../utils/format";
import { segmentColor } from "../utils/colors";
import { topTargets, canalPrincipal } from "../utils/stats";
import { CANALES } from "../i18n/es";
import type { CustomerWithPrediction } from "../data/types";

/** Cuántas filas por página se pueden pedir. La tabla trae 50, así que
    ese es el tope real y no hace falta ofrecer más. */
const TAMANOS = [10, 25, 50] as const;
const TAM_INICIAL = 25;

/** Para ordenar por canal: agrupa, que es lo que se quiere al pulsar. */
const ORDEN_CANAL: Record<string, number> = {
  pct_store: 0, pct_web: 1, pct_catalog: 2,
};

type ClaveOrden = keyof CustomerWithPrediction | "canal";

interface TableState {
  sortKey: ClaveOrden;
  sortDir: "asc" | "desc";
  page: number;
  /** Filas por página. Lo elige quien mira, desde el pie de la tabla. */
  tam: number;
}

let state: TableState = {
  sortKey: "rf_proba",
  sortDir: "desc",
  page: 0,
  tam: TAM_INICIAL,
};

/** Filas marcadas, por `record_id`. Se acumulan: cada clic suma una. */
const marcadas = new Set<number>();

/**
 * Donde vive la tabla ahora mismo.
 *
 * No es un detalle: `App.init()` llama a `render()` dos veces -una desde
 * `bindRouter()` y otra al final-, asi que el nodo de la tabla se
 * reemplaza. El oyente de "clic fuera" se registra una sola vez, y si
 * guardara el contenedor del primer dibujado quedaria apuntando a un
 * nodo ya desconectado: cada clic DENTRO de la tabla le pareceria un
 * clic fuera y borraria el marcado. Pasaba: solo quedaba marcada la
 * ultima fila pulsada.
 */
let contenedorActual: HTMLElement | null = null;

/** El valor por el que se ordena. El canal no es un campo: se deriva. */
function valorOrden(d: CustomerWithPrediction, clave: ClaveOrden): number {
  if (clave === "canal") return ORDEN_CANAL[canalPrincipal(d)] ?? 9;
  return d[clave] as number;
}

export function renderCustomerTable(
  container: HTMLElement,
  data: CustomerWithPrediction[],
): void {
  const targets = topTargets(data, 50);
  render(container, targets);
}

function render(container: HTMLElement, data: CustomerWithPrediction[]): void {
  contenedorActual = container;

  const sorted = sort(
    data,
    state.sortDir === "asc"
      ? (a, b) => ascending(valorOrden(a, state.sortKey), valorOrden(b, state.sortKey))
      : (a, b) => descending(valorOrden(a, state.sortKey), valorOrden(b, state.sortKey)),
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / state.tam));
  // al agrandar la página, la actual puede dejar de existir
  state.page = Math.min(Math.max(0, state.page), totalPages - 1);
  const desde = state.page * state.tam;
  const pageData = sorted.slice(desde, desde + state.tam);

  const cols: Array<{ key: ClaveOrden; label: string; num?: boolean }> = [
    { key: "record_id",          label: "ID" },
    { key: "customer_segment",   label: "Segmento" },
    { key: "rf_proba",           label: "Probabilidad" },
    { key: "Customer_Days",      label: "Antigüedad",     num: true },
    { key: "Recency",            label: "Última compra",  num: true },
    { key: "canal",              label: "Canal principal" },
    { key: "AcceptedCmpOverall", label: "Campañas",       num: true },
    { key: "MntTotal",           label: "Gasto total",    num: true },
  ];

  container.innerHTML = `
    <div class="mobile-table-scroll" tabindex="0" role="region" aria-label="Tabla de clientes con desplazamiento horizontal">
    <table class="data-table">
      <thead>
        <tr>
          ${cols.map(({ key, label, num }) => `
            <th class="sortable ${state.sortKey === key ? "sorted" : ""}"
                data-key="${key}" ${num ? 'style="text-align:right"' : ""}>
              ${label}
              <span class="sort-icon">${
                state.sortKey === key ? (state.sortDir === "asc" ? "↑" : "↓") : "↕"
              }</span>
            </th>
          `).join("")}
        </tr>
      </thead>
      <tbody>
        ${pageData.map((d) => {
          const segColor = segmentColor(d.customer_segment);
          const probFill = Math.round(d.rf_proba * 100);
          const canal = canalPrincipal(d);
          return `
            <tr data-id="${d.record_id}" class="${marcadas.has(d.record_id) ? "fila-marcada" : ""}">
              <td class="mono">#${d.record_id}</td>
              <td>
                <span class="segment-badge"
                      style="background:${segColor}22;color:${segColor};border:1px solid ${segColor}44">
                  ${SEGMENT_LABELS[d.customer_segment] ?? d.customer_segment}
                </span>
              </td>
              <td>
                <div class="prob-bar">
                  <span class="mono">${fmtProba(d.rf_proba)}</span>
                  <div class="prob-bar-track">
                    <div class="prob-bar-fill" style="width:${probFill}%"></div>
                  </div>
                </div>
              </td>
              <td class="mono" style="text-align:right">${fmtAntiguedad(d.Customer_Days)}</td>
              <td class="mono" style="text-align:right">${fmtDias(d.Recency)}</td>
              <td><span class="canal-chip">${CANALES[canal]}</span></td>
              <td class="mono" style="text-align:right">${d.AcceptedCmpOverall}</td>
              <td class="mono" style="text-align:right">${fmtCurrency(d.MntTotal)}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
    </div>
    <div class="pagination">
      <label class="pagination-tam">
        Filas
        <select id="tam-select" aria-label="Filas por página">
          ${TAMANOS.map((n) => `
            <option value="${n}" ${n === state.tam ? "selected" : ""}>${
              n >= data.length ? `Todas (${fmtInt(data.length)})` : n
            }</option>
          `).join("")}
        </select>
      </label>
      <span class="pagination-info">
        ${fmtInt(desde + 1)}–${fmtInt(desde + pageData.length)} de ${fmtInt(data.length)}
        · página ${state.page + 1} de ${totalPages}
      </span>
      <button class="pagination-btn" id="prev-btn" ${state.page === 0 ? "disabled" : ""}>← Anterior</button>
      <button class="pagination-btn" id="next-btn" ${state.page >= totalPages - 1 ? "disabled" : ""}>Siguiente →</button>
    </div>
  `;

  pintarMarcadas(container);

  // Cabeceras: ordenar
  container.querySelectorAll<HTMLElement>("th[data-key]").forEach((th) => {
    th.style.cursor = "pointer";
    th.addEventListener("click", () => {
      const key = th.dataset["key"] as ClaveOrden;
      if (state.sortKey === key) {
        state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
      } else {
        state.sortKey = key;
        state.sortDir = "desc";
      }
      state.page = 0;
      render(container, data);
    });
  });

  // Marcar filas. Cada clic suma una; volver a pulsarla la quita.
  container.querySelectorAll<HTMLTableRowElement>("tbody tr[data-id]").forEach((tr) => {
    tr.addEventListener("click", () => {
      const id = Number(tr.dataset["id"]);
      if (marcadas.has(id)) marcadas.delete(id);
      else marcadas.add(id);
      pintarMarcadas(container);
    });
  });

  // Filas por página. Se vuelve a la primera: mantener la página al
  // cambiar el tamaño deja al lector en un sitio que no pidió.
  container.querySelector<HTMLSelectElement>("#tam-select")
    ?.addEventListener("change", (e) => {
      state.tam = Number((e.target as HTMLSelectElement).value);
      state.page = 0;
      render(container, data);
    });

  container.querySelector("#prev-btn")?.addEventListener("click", () => {
    state.page = Math.max(0, state.page - 1);
    render(container, data);
  });
  container.querySelector("#next-btn")?.addEventListener("click", () => {
    state.page = Math.min(totalPages - 1, state.page + 1);
    render(container, data);
  });
}

/**
 * Aplica el marcado sin volver a dibujar la tabla.
 *
 * Redibujarla en cada clic perdería el desplazamiento y cortaría la
 * transición, que es justo lo que hace que se vea el cambio.
 */
function pintarMarcadas(container: HTMLElement): void {
  const tabla = container.querySelector<HTMLTableElement>(".data-table");
  if (!tabla) return;
  tabla.classList.toggle("con-marcadas", marcadas.size > 0);
  tabla.querySelectorAll<HTMLTableRowElement>("tbody tr[data-id]").forEach((tr) => {
    tr.classList.toggle("fila-marcada", marcadas.has(Number(tr.dataset["id"])));
  });
}

/**
 * Un clic fuera de la tabla apaga el marcado.
 *
 * Va en el documento y una sola vez, no por render: si se registrara en
 * cada dibujado se acumularía un oyente por cada clic en una cabecera.
 * Por eso mira `contenedorActual` y no el contenedor que recibió: ese
 * envejece, la variable no.
 */
let escuchaPuesta = false;
export function escucharClicFuera(): void {
  if (escuchaPuesta) return;
  escuchaPuesta = true;
  document.addEventListener("click", (e) => {
    if (marcadas.size === 0 || !contenedorActual) return;
    const dentro = (e.target as HTMLElement)?.closest?.(".data-table");
    if (dentro && contenedorActual.contains(dentro)) return;
    marcadas.clear();
    pintarMarcadas(contenedorActual);
  });
}
