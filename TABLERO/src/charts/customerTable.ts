/**
 * Sortable, paginated table — Top 50 customers to target (by rf_proba desc).
 * Pure HTML (not SVG) for accessibility and sortability.
 */

import { sort, ascending, descending } from "d3";
import { fmtCurrency, fmtProba, fmtInt, SEGMENT_LABELS } from "../utils/format";
import { segmentColor } from "../utils/colors";
import { topTargets } from "../utils/stats";
import type { CustomerWithPrediction } from "../data/types";

const PAGE_SIZE = 25;

interface TableState {
  sortKey:  keyof CustomerWithPrediction | "rf_proba";
  sortDir:  "asc" | "desc";
  page:     number;
}

let state: TableState = { sortKey: "rf_proba", sortDir: "desc", page: 0 };

export function renderCustomerTable(
  container: HTMLElement,
  data: CustomerWithPrediction[],
): void {
  const targets = topTargets(data, 50);
  render(container, targets);
}

function render(container: HTMLElement, data: CustomerWithPrediction[]): void {
  // Sort
  const sorted = sort(
    data,
    state.sortDir === "asc"
      ? (a, b) => ascending(a[state.sortKey] as number, b[state.sortKey] as number)
      : (a, b) => descending(a[state.sortKey] as number, b[state.sortKey] as number),
  );

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  state.page = Math.min(state.page, totalPages - 1);
  const pageData = sorted.slice(state.page * PAGE_SIZE, (state.page + 1) * PAGE_SIZE);

  const cols: Array<{ key: string; label: string; sortable: boolean }> = [
    { key: "record_id",       label: "ID",          sortable: true },
    { key: "customer_segment",label: "Segment",     sortable: true },
    { key: "Income",          label: "Income",      sortable: true },
    { key: "rfm_score",       label: "RFM",         sortable: true },
    { key: "rf_proba",        label: "RF Prob.",    sortable: true },
    { key: "lr_proba",        label: "LR Prob.",    sortable: true },
    { key: "AcceptedCmpOverall", label: "Past Acc.", sortable: true },
    { key: "MntTotal",        label: "Total Spend", sortable: true },
  ];

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          ${cols.map(({ key, label, sortable }) => `
            <th class="${sortable ? "sortable" : ""} ${state.sortKey === key ? "sorted" : ""}"
                data-key="${key}">
              ${label}
              ${sortable ? `<span class="sort-icon">${
                state.sortKey === key ? (state.sortDir === "asc" ? "↑" : "↓") : "↕"
              }</span>` : ""}
            </th>
          `).join("")}
        </tr>
      </thead>
      <tbody>
        ${pageData.map((d) => {
          const segColor = segmentColor(d.customer_segment);
          const probFill = Math.round(d.rf_proba * 100);
          return `
            <tr>
              <td class="mono">#${d.record_id}</td>
              <td>
                <span class="segment-badge"
                      style="background:${segColor}22;color:${segColor};border:1px solid ${segColor}44">
                  ${SEGMENT_LABELS[d.customer_segment] ?? d.customer_segment}
                </span>
              </td>
              <td class="mono">${fmtCurrency(d.Income)}</td>
              <td class="mono">${fmtInt(d.rfm_score)}</td>
              <td>
                <div class="prob-bar">
                  <span class="mono">${fmtProba(d.rf_proba)}</span>
                  <div class="prob-bar-track">
                    <div class="prob-bar-fill" style="width:${probFill}%"></div>
                  </div>
                </div>
              </td>
              <td class="mono">${fmtProba(d.lr_proba)}</td>
              <td class="mono" style="text-align:center">${d.AcceptedCmpOverall}</td>
              <td class="mono">${fmtCurrency(d.MntTotal)}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
    <div class="pagination">
      <span class="pagination-info">
        ${fmtInt(data.length)} customers · page ${state.page + 1} of ${totalPages}
      </span>
      <button class="pagination-btn" id="prev-btn" ${state.page === 0 ? "disabled" : ""}>← Prev</button>
      <button class="pagination-btn" id="next-btn" ${state.page >= totalPages - 1 ? "disabled" : ""}>Next →</button>
    </div>
  `;

  // Sort headers
  container.querySelectorAll<HTMLElement>("th[data-key]").forEach((th) => {
    th.style.cursor = "pointer";
    th.addEventListener("click", () => {
      const key = th.dataset["key"] as keyof CustomerWithPrediction | "rf_proba";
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

  // Pagination
  container.querySelector("#prev-btn")?.addEventListener("click", () => {
    state.page = Math.max(0, state.page - 1);
    render(container, data);
  });
  container.querySelector("#next-btn")?.addEventListener("click", () => {
    state.page = Math.min(totalPages - 1, state.page + 1);
    render(container, data);
  });
}
