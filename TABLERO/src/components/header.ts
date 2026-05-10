/**
 * App header — logo, title, nav tabs, model badge.
 */

export type Page = "executive" | "marketing" | "targets";

export function renderHeader(container: HTMLElement, currentPage: Page): void {
  container.innerHTML = `
    <header class="header">
      <a class="header-brand" href="#executive">
        <div class="header-logo">iF</div>
        <div>
          <div class="header-title">iFood Marketing Analytics</div>
        </div>
      </a>

      <nav class="header-nav">
        <a href="#executive"
           class="header-tab ${currentPage === "executive" ? "active" : ""}">
          Análisis Gerencial
        </a>
        <a href="#marketing"
           class="header-tab ${currentPage === "marketing" ? "active" : ""}">
          Análisis Marketing
        </a>
        <a href="#targets"
           class="header-tab ${currentPage === "targets" ? "active" : ""}">
          Plan de Acción
        </a>
      </nav>

      <span class="header-badge">ML v1.0 · 2,205 customers</span>
    </header>
  `;
}
