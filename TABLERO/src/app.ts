/**
 * App orchestrator — data loading, hash routing, filter management, rendering.
 */

import { loadAll, loadFeatureImportances } from "./data/loader";
import { defaultFilters } from "./data/types";
import { renderHeader } from "./components/header";
import { renderSidebar } from "./components/sidebar";
import { renderExecutive } from "./pages/executive";
import { renderMarketing } from "./pages/marketing";
import { renderTargets } from "./pages/targets";
import type { CustomerWithPrediction, Filters, FeatureImportance } from "./data/types";
import type { Page } from "./components/header";

export class App {
  private customers: CustomerWithPrediction[] = [];
  private featureImportances: FeatureImportance[] = [];
  private page: Page = "executive";
  private filters: Filters = defaultFilters();

  constructor(private root: HTMLElement) {}

  async init(): Promise<void> {
    // Show loading state
    this.root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;height:100vh;
                  font-family:system-ui;font-size:14px;color:#868e96">
        Cargando el tablero…
      </div>`;

    // Load data
    [this.customers, this.featureImportances] = await Promise.all([
      loadAll(),
      loadFeatureImportances(),
    ]);

    // Build shell
    this.root.innerHTML = `
      <div class="app">
        <div id="header"></div>
        <div class="main">
          <div id="sidebar"></div>
          <main id="page"></main>
        </div>
      </div>
    `;

    this.bindRouter();
    this.render();
    let viewportWidth = window.innerWidth;
    let resizeTimer: number | undefined;
    window.addEventListener('resize', () => {
      const nextWidth = window.innerWidth;
      if (nextWidth === viewportWidth) return;
      const involvesPhone = Math.min(viewportWidth, nextWidth) <= 640;
      viewportWidth = nextWidth;
      if (!involvesPhone) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => this.render(), 200);
    });
  }

  private bindRouter(): void {
    const resolve = () => {
      const hash = window.location.hash.slice(1);
      if (hash === "marketing") this.page = "marketing";
      else if (hash === "targets") this.page = "targets";
      else this.page = "executive";
      this.render();
    };
    window.addEventListener("hashchange", resolve);
    resolve();
  }

  private render(): void {
    const filtered = this.applyFilters();

    renderHeader(
      document.getElementById("header")!,
      this.page,
    );

    renderSidebar(
      document.getElementById("sidebar")!,
      this.filters,
      (updated) => {
        this.filters = { ...this.filters, ...updated };
        this.render();
      },
    );

    const pageEl = document.getElementById("page")!;

    if (this.page === "executive") {
      renderExecutive(pageEl, filtered, this.customers, (partial) => {
        this.filters = { ...this.filters, ...partial };
        this.render();
      });
    } else if (this.page === "marketing") {
      renderMarketing(
        pageEl,
        filtered,
        this.customers,
        this.featureImportances,
      );
    } else {
      renderTargets(pageEl, filtered, this.customers);
    }
  }

  private applyFilters(): CustomerWithPrediction[] {
    let result = this.customers;

    // Segment filter
    if (this.filters.segments.size > 0) {
      result = result.filter((c) => this.filters.segments.has(c.customer_segment as never));
    }

    // Partner filter
    if (this.filters.hasPartner === "yes") {
      result = result.filter((c) => c.has_partner === 1);
    } else if (this.filters.hasPartner === "no") {
      result = result.filter((c) => c.has_partner === 0);
    }

    // Age group filter
    if (this.filters.ageGroups.size > 0) {
      result = result.filter((c) => this.filters.ageGroups.has(c.age_group as never));
    }

    // Brush range filter (Income × MntTotal)
    if (this.filters.brushedRange) {
      const { x0, x1, y0, y1 } = this.filters.brushedRange;
      result = result.filter(
        (c) => c.Income >= x0 && c.Income <= x1 && c.MntTotal >= y0 && c.MntTotal <= y1,
      );
    }

    return result;
  }
}
