/**
 * Singleton tooltip — shared across all charts.
 * Mount once; show/hide via API calls.
 */

let el: HTMLDivElement | null = null;

function getEl(): HTMLDivElement {
  if (!el) {
    el = document.createElement("div");
    el.className = "chart-tooltip";
    document.body.appendChild(el);
  }
  return el;
}

export const tooltip = {
  show(html: string, x: number, y: number): void {
    const t = getEl();
    t.innerHTML = html;
    t.classList.add("visible");

    // Ensure tooltip stays inside viewport
    const margin = 12;
    const tw = 240;
    const th = t.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = x + margin;
    let top  = y - th / 2;

    if (left + tw > vw - margin) left = x - tw - margin;
    if (top < margin) top = margin;
    if (top + th > vh - margin) top = vh - th - margin;

    if (vw <= 640) {
      left = Math.max(margin, Math.min(left, vw - t.offsetWidth - margin));
      top = Math.max(margin, top);
    }

    t.style.left = `${left}px`;
    t.style.top  = `${top}px`;
  },

  hide(): void {
    getEl().classList.remove("visible");
  },

  /** Build a standard tooltip HTML block */
  html(title: string, rows: Array<[string, string]>): string {
    const rowHtml = rows
      .map(([k, v]) => `<div class="tooltip-row"><span class="tooltip-key">${k}</span><span class="tooltip-val">${v}</span></div>`)
      .join("");
    return `<div class="tooltip-title">${title}</div>${rowHtml}`;
  },
};
