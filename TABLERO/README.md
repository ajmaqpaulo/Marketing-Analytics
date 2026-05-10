# iFood Marketing Analytics Dashboard

Standalone TypeScript + D3.js dashboard for iFood marketing data — two pages (Executive and Marketing) consuming the model outputs from the DATA_PARK ML pipeline.

**Pattern**: Power BI Custom Visuals approach (TypeScript + D3 + SVG), built as a static Vite site.

## Architecture

```mermaid
graph LR
    CSV[public/marketing_features.csv] --> Loader[data/loader.ts]
    PredCSV[public/predictions.csv] --> Loader
    FeatCSV[public/feature_importances.csv] --> Loader
    Loader --> App[app.ts — router + filter engine]
    App --> Exec[pages/executive.ts]
    App --> Mkt[pages/marketing.ts]
    Exec --> C1[KPI Cards]
    Exec --> C2[Donut Chart]
    Exec --> C3[Campaign Bars]
    Exec --> C4[Scatter + D3 Brush]
    Exec --> C5[Small Multiples]
    Mkt  --> C6[Beeswarm — Force Simulation]
    Mkt  --> C7[Radar Chart]
    Mkt  --> C8[Lift Chart]
    Mkt  --> C9[Feature Importance Bars]
    Mkt  --> C10[Education × Income Heatmap]
    Mkt  --> C11[Sortable Customer Table]
```

## Quick Start

```powershell
# 1. Install dependencies (already done during setup)
cd C:\Portafolio\DATA_PARK\TABLERO
npm install

# 2. Precompute predictions (run once — requires trained models in ../MODELS/)
cd C:\Portafolio\DATA_PARK
python TABLERO/scripts/precompute_predictions.py

# 3. Start dev server
cd C:\Portafolio\DATA_PARK\TABLERO
npm run dev
# Opens at http://localhost:5174

# 4. Production build
npm run build
# Output in dist/ — ready to serve or embed as iframe
npm run preview   # preview production build
```

## Data Files

| File | Source | Size | Description |
|------|--------|------|-------------|
| `public/marketing_features.csv` | DATA_PARK/DATA/PROCESSED | 470 KB | 2,205 customers × 56 features |
| `public/predictions.csv` | Precomputed from ML models | ~60 KB | 2,205 × 3 (record_id, lr_proba, rf_proba) |
| `public/feature_importances.csv` | Precomputed from models | ~3 KB | 48 features × 3 (feature, rf_importance, lr_coef_abs) |

## Pages

### Análisis Gerencial (Executive)

Target audience: CEOs, CFOs, Head of Marketing.

| Chart | D3 technique | Insight |
|-------|-------------|---------|
| KPI Cards (4) | d3-format, CSS | Revenue, customers, response rate, avg CLV |
| Donut Chart | d3-shape arc + pie | Customer segment distribution |
| Campaign Bars | Horizontal bars | Which campaign performed best |
| Scatter + Brush | d3-brush (linked views) | Income vs spend; brush drives all chart filters |
| Small Multiples | 6 mini bar charts | Spend by category, segmented |

### Análisis Marketing

Target audience: Marketing managers, growth analysts, data team.

| Chart | D3 technique | Insight |
|-------|-------------|---------|
| Beeswarm | d3-force simulation | Predicted probability distribution, one dot/customer |
| Radar Chart | Polar coordinates | Channel preference per value segment |
| Lift Chart | Two-line overlay | Campaign ROI vs random targeting |
| Feature Bars | Horizontal bars | RF feature importance top 15 |
| Education × Income Heatmap | Sequential color scale | Which demographic to target |
| Customer Table | HTML table + sort/paginate | Top 50 customers to contact, sorted by probability |

## Tech Stack

| Technology | Version | Role |
|------------|---------|------|
| TypeScript | 5.x strict | Type safety + autocomplete |
| D3.js | 7.x | All chart rendering (pure SVG) |
| Vite | 5.x | Dev server + production build |
| CSS Custom Properties | — | Light corporate theme, zero framework dependency |
| IBM Plex Sans | Google Fonts | Body typography (technical, precise) |
| DM Serif Display | Google Fonts | KPI hero numbers (editorial) |

**Not used**: React, Vue, Tailwind, Recharts, Chart.js — demonstrating pure D3 mastery.

## Design Decisions

**Why pure D3 (no React)?**
This dashboard demonstrates the same pattern used in Power BI Custom Visuals development — TypeScript + D3 + SVG without framework overhead. A recruiter who recognises this pattern immediately understands you can deliver production-grade custom visuals for Power BI or any BI platform.

**Why light corporate theme?**
Business analytics dashboards are typically presented in executive settings (projectors, conference rooms, printed reports). Light themes with high contrast print well and read cleanly on all display types.

**Why precomputed predictions?**
The JS dashboard cannot load Python joblib models. Precomputing once and storing as CSV is the correct pattern used in production ML systems (model serving is a separate concern from presentation).

## Portfolio Integration

This dashboard is designed to be integrated into the main portfolio as an iframe or dedicated sub-route:

```html
<!-- In main portfolio (React/Vite) -->
<iframe
  src="http://localhost:5174"   <!-- dev  -->
  src="/tablero/index.html"     <!-- prod (after copy dist/ to public/tablero/) -->
  width="100%"
  height="800px"
  style="border:none"
/>
```

Or serve the `dist/` folder on a subdomain: `analytics.pauloandrade.dev`.
