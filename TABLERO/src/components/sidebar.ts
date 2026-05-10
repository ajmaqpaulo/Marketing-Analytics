/**
 * Filter sidebar — segment, education, partner, age group filters.
 */

import type { Filters } from "../data/types";
import { SEGMENT_ORDER } from "../theme/colors";
import { SEGMENT_LABELS } from "../utils/format";

export function renderSidebar(
  container: HTMLElement,
  filters: Filters,
  onChange: (updated: Partial<Filters>) => void,
): void {
  container.innerHTML = `
    <aside class="sidebar">
      <p class="sidebar-section-title">Filters</p>

      <!-- Customer Segment -->
      <div class="filter-group">
        <label class="filter-label">Customer Segment</label>
        <div class="filter-checkboxes" id="filter-segment">
          ${SEGMENT_ORDER.map((seg) => `
            <label class="filter-checkbox-item">
              <input type="checkbox" value="${seg}"
                ${filters.segments.size === 0 || filters.segments.has(seg) ? "checked" : ""} />
              <span>${SEGMENT_LABELS[seg]}</span>
            </label>
          `).join("")}
        </div>
      </div>

      <!-- Has Partner -->
      <div class="filter-group">
        <label class="filter-label">Partnership Status</label>
        <select class="filter-select" id="filter-partner">
          <option value="all"  ${filters.hasPartner === "all"  ? "selected" : ""}>All</option>
          <option value="yes"  ${filters.hasPartner === "yes"  ? "selected" : ""}>Has partner</option>
          <option value="no"   ${filters.hasPartner === "no"   ? "selected" : ""}>No partner</option>
        </select>
      </div>

      <!-- Age Group -->
      <div class="filter-group">
        <label class="filter-label">Age Group</label>
        <select class="filter-select" id="filter-age">
          <option value="">All ages</option>
          ${(["18-29","30-44","45-59","60+"] as const).map((ag) =>
            `<option value="${ag}" ${filters.ageGroups.has(ag) ? "selected" : ""}>${ag}</option>`
          ).join("")}
        </select>
      </div>

      <button class="sidebar-reset" id="sidebar-reset">Reset filters</button>
    </aside>
  `;

  // ── Bind events ────────────────────────────────────────────────────

  // Segment checkboxes
  container.querySelectorAll<HTMLInputElement>("#filter-segment input").forEach((cb) => {
    cb.addEventListener("change", () => {
      const checked = new Set<Filters["segments"] extends Set<infer T> ? T : never>();
      container.querySelectorAll<HTMLInputElement>("#filter-segment input:checked").forEach((el) => {
        checked.add(el.value as never);
      });
      onChange({ segments: checked });
    });
  });

  // Partner radio
  container.querySelector<HTMLSelectElement>("#filter-partner")?.addEventListener("change", (e) => {
    onChange({ hasPartner: (e.target as HTMLSelectElement).value as Filters["hasPartner"] });
  });

  // Age group
  container.querySelector<HTMLSelectElement>("#filter-age")?.addEventListener("change", (e) => {
    const val = (e.target as HTMLSelectElement).value;
    onChange({ ageGroups: val ? new Set([val as Filters["ageGroups"] extends Set<infer T> ? T : never]) : new Set() });
  });

  // Reset
  container.querySelector("#sidebar-reset")?.addEventListener("click", () => {
    onChange({
      segments: new Set(),
      hasPartner: "all",
      ageGroups: new Set(),
      brushedRange: null,
    });
  });
}
