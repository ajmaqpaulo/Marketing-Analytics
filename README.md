# Marketing Analytics — End-to-End Data Project

> Pipeline completo de analítica de marketing: **ETL → ELT → Machine Learning → Dashboard interactivo**, sobre el dataset iFood (2,205 clientes).

[![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![D3.js](https://img.shields.io/badge/D3.js-7.x-F9A03C?logo=d3.js&logoColor=white)](https://d3js.org/)
[![Vite](https://img.shields.io/badge/Vite-5.x-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.6-F7931E?logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![pandera](https://img.shields.io/badge/pandera-validated-2D9F4D)](https://pandera.readthedocs.io/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

---

## 🎯 Highlights

| Capa | Stack | Resultado |
|------|-------|-----------|
| **Validación de datos** | Pandera schemas + custom quality checks | 100% schema compliance, 5 quality checks pasando |
| **ETL → ELT** | pandas + Jupyter, audit-tracked | 2,205 × 39 → 2,205 × 56 (15 features de negocio derivados) |
| **ML — Baseline** | Logistic Regression + StandardScaler pipeline | **ROC-AUC 0.92** · Recall 80.6% |
| **ML — Main** | Random Forest + class-weight balanced | **ROC-AUC 0.91** · Precision 71% |
| **Explainability** | SHAP (LinearExplainer + TreeExplainer) | Top features identificados con consenso entre ambos modelos |
| **Dashboard** | TypeScript + D3.js v7 (no React) | 11 charts, 3 páginas, linked views via D3 brush |
| **Business value** | Lift chart + Precision@k | **Targeting top 30% captura 88% de respondedores** (2.9× lift) |

---

## 📐 Architecture

```mermaid
graph LR
    K[Kaggle API] -->|download_data.py| R[(DATA/RAW)]
    R -->|01_etl.ipynb| S[(DATA/STAGING)]
    S -->|02_elt.ipynb| P[(DATA/PROCESSED)]
    P -->|04_ml_model.ipynb| M[MODELS/<br/>LR + RF + SHAP]
    P -->|public/| D[TABLERO/<br/>D3.js Dashboard]
    M -->|joblib + JSON| D

    classDef store fill:#fff1f2,stroke:#e63946,color:#1a1a2e
    classDef compute fill:#e7f5ff,stroke:#1971c2,color:#1a1a2e
    classDef output fill:#ebfbee,stroke:#2f9e44,color:#1a1a2e
    class R,S,P store
    class M output
    class D output
```

---

## 📊 Model Performance

Evaluado sobre el holdout test set (441 clientes, ~15% positivos, sin tocar durante training/CV).

| Model | Test ROC-AUC | F1 | Precision | Recall | CV ROC-AUC (5-fold) |
|-------|:------------:|:--:|:---------:|:------:|:-------------------:|
| **Logistic Regression** | **0.9155** | **0.6243** | 0.5094 | **0.8060** | 0.9038 ± 0.018 |
| **Random Forest** | 0.9066 | 0.5143 | **0.7105** | 0.4030 | **0.9090 ± 0.028** |

> 💡 **Insight clave**: ambos modelos llegan a ROC-AUC > 0.90 — la diferencia (0.009) está dentro del std de CV. **No es estadísticamente significativa**. La diferencia operacional real está en el trade-off Precision↔Recall:
>
> - **LR captura 80.6% de los respondedores reales** — preferible cuando el costo de perder un cliente excede el costo de un contacto extra.
> - **RF tiene 71% de precisión** — preferible cuando contactar a un no-respondedor tiene costo alto (telemarketing, regalos físicos).

### 🔍 SHAP Explainability

Random Forest con `TreeExplainer` muestra que los drivers principales son consistentes con la intuición de negocio:

![SHAP Summary — Random Forest](MODELS/shap_summary_rf.png)

Los 5 features más importantes por consenso entre LR y RF:

1. **Customer_Days** — antigüedad del cliente (proxy de relación)
2. **pct_store** — preferencia por compras en tienda física
3. **AcceptedCmpOverall** — historial de aceptación de campañas
4. **acceptance_rate** — tasa de respuesta a campañas previas
5. **rfm_score** — score compuesto Recency-Frequency-Monetary

---

## 🚀 Quick Start

### 1. Setup environment

```powershell
# Clone the repo
git clone https://github.com/<usuario>/Marketing-Analytics.git
cd Marketing-Analytics

# Python dependencies
pip install -r requirements.txt

# Configure Kaggle API (one-time)
# 1. Get token at kaggle.com → Settings → API → "Create New Token"
# 2. Set environment variable:
$env:KAGGLE_API_TOKEN = "KGAT_your_token_here"

# Download raw data
python SERVICE/download_data.py
```

### 2. Run the pipeline

```powershell
# ETL — RAW → STAGING (validation, audit, quality checks)
python -m jupyter nbconvert --to notebook --execute --inplace JUPYTER/01_etl.ipynb

# ELT — STAGING → PROCESSED (15 derived features)
python -m jupyter nbconvert --to notebook --execute --inplace JUPYTER/02_elt.ipynb

# ML — Train both models (LR baseline + RF main) + SHAP analysis
python -m jupyter nbconvert --to notebook --execute --inplace JUPYTER/04_ml_model.ipynb

# Generate dashboard predictions
python TABLERO/scripts/precompute_predictions.py
```

### 3. Launch the dashboard

```powershell
cd TABLERO
npm install
npm run dev
# Opens at http://localhost:5174
```

---

## 📁 Project Structure

```
Marketing-Analytics/
├── DATA/
│   ├── RAW/               ← Raw Kaggle CSV (gitignored, downloadable)
│   ├── STAGING/           ← ETL output: validated + audit-tracked
│   └── PROCESSED/         ← ELT output: 15 derived features
├── JUPYTER/
│   ├── 01_etl.ipynb       ← Schema validation + quality checks
│   ├── 02_elt.ipynb       ← Feature engineering (RFM, segments, ratios)
│   └── 04_ml_model.ipynb  ← Training, evaluation, SHAP, persistence
├── SERVICE/
│   ├── config.py          ← Single source of truth (paths, constants)
│   ├── download_data.py   ← Kaggle API integration
│   ├── etl_utils.py       ← Pandera schemas, hashing, audit columns
│   ├── elt_utils.py       ← Feature derivation functions
│   └── ml_utils.py        ← Model factories, evaluation, SHAP plotting
├── MODELS/
│   ├── *.joblib           ← Persisted models (LR pipeline + RF pipeline)
│   ├── *_metadata.json    ← Per-model metadata (metrics, sklearn version)
│   └── shap_*.png         ← SHAP visualizations
└── TABLERO/
    ├── src/
    │   ├── charts/        ← 11 D3 chart modules (pure SVG)
    │   ├── pages/         ← Executive · Marketing · Action Plan
    │   ├── components/    ← Header, Sidebar, Tooltip
    │   ├── data/          ← TypeScript types + d3.csv loader
    │   ├── theme/         ← Light corporate palette + CSS
    │   └── utils/         ← Formatters, stats, color helpers
    ├── scripts/
    │   └── precompute_predictions.py  ← Bridge between Python ML and JS dashboard
    └── public/            ← Static CSVs consumed by the dashboard
```

---

## 🔬 Pipeline Phases

### Phase 1 — ETL (Extract, Transform, Load)
**Input**: Raw Kaggle CSV · **Output**: validated, audit-tracked CSV

- **Pandera schema** with 39 column validators (types, ranges, allowed values)
- **5 domain quality checks**: marital one-hot consistency, education one-hot consistency, AcceptedCmpOverall coherence, MntTotal ≈ sum(Mnt*), Income outlier flagging
- **Audit columns** added per row: `load_date`, `source_file`, `record_id`, `pipeline_version` → full lineage
- **Run reports** persisted as JSON: input hash, duration, column changes, quality results

### Phase 2 — ELT (Extract, Load, Transform)
**Input**: cleaned CSV · **Output**: feature-rich CSV (56 columns)

15 features derivados con justificación de negocio:

| Feature | Tipo | Por qué |
|---------|------|---------|
| `total_children`, `has_partner` | int / binary | Composición del hogar → poder adquisitivo |
| `education_level` | ordinal 1-5 | Codificación interpretable para LR |
| `age_group`, `income_bracket` | categorical | Segmentación demográfica |
| `pct_web/store/catalog/deals` | float [0,1] | Preferencia de canal → personalización |
| `rfm_recency/frequency/monetary/score` | quintil 1-5 | Marco RFM clásico de retail |
| `customer_segment` | low/mid/high/top | Segmentación por valor (cuartiles MntTotal) |
| `acceptance_rate` | float [0,1] | Engagement histórico |

### Phase 3 — Machine Learning
**Input**: feature CSV · **Output**: 2 modelos persistidos + SHAP plots

**Methodology — baseline-first**:
1. Stratified 80/20 split (preserva ratio ~15% positivos)
2. **Logistic Regression baseline**: `Pipeline(SimpleImputer + StandardScaler + LR)`, class_weight balanced
3. **Random Forest main**: `Pipeline(SimpleImputer + RF)`, 300 árboles, class_weight balanced
4. **5-fold Stratified CV** sobre training set (test holdout intacto)
5. **Métricas múltiples**: ROC-AUC, F1, Precision, Recall, Precision@k, Lift
6. **SHAP**: LinearExplainer (LR sobre datos escalados) + TreeExplainer (RF sobre datos imputados)
7. **Persistencia**: joblib + metadata JSON con métricas, versión sklearn, fecha

---

## 🧠 Architecture Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Schema validation | Pandera | Lighter than great-expectations; perfect for 2k rows; expressed as Python code |
| DataFrame library | pandas | Industry standard at this scale; data fits in memory |
| Imputation strategy | SimpleImputer in Pipeline (median) | Robust to outliers; learned per fold during CV (no leakage) |
| Class imbalance | `class_weight='balanced'` | Preserves real distribution (no synthetic data via SMOTE) |
| Model #1 | Logistic Regression baseline | Methodologically rigorous; interpretable via coefficients |
| Model #2 | Random Forest | Captures non-linear interactions; native feature importance |
| Why NOT XGBoost | — | Comparing 2 ensembles less educational than comparing paradigms (linear vs tree) |
| Explainability | SHAP (LinearExplainer + TreeExplainer) | Unified framework comparing models on the same scale |
| Dashboard framework | Pure D3 v7 (no React) | Mirrors Power BI Custom Visuals pattern; demonstrates low-level mastery |
| Dashboard styling | Vanilla CSS + custom properties | Full control; no Tailwind/styled-components dependency |
| Typography | DM Serif Display + IBM Plex Sans | Editorial KPI numbers + technical body — avoids generic aesthetics |

---

## 🎨 Dashboard

**3 páginas, 11 charts, light corporate theme:**

### Análisis Gerencial
- 4 KPI cards (customers, revenue, response rate, avg CLV)
- Donut chart — customer segments
- Horizontal bars — campaign performance
- **Brushable scatter** — Income × Spend with linked-view filtering
- Small multiples — spend by category × segment

### Análisis Marketing
- **Beeswarm** with d3-force simulation — predicted probability per customer
- Radar chart — channel mix per segment
- **Lift chart** overlay (LR vs RF)
- Feature importance horizontal bars
- **Heatmap** — Education × Income → response rate

### Plan de Acción
- 4 KPI cards summarising the targeting plan
- **Top 50 customers table** — sortable, paginated, ranked by RF probability

---

## 🛠️ Tech Stack

### Python (Pipeline)
```
pandas 2.x  ·  numpy 1.x  ·  pandera 0.18+
scikit-learn 1.6  ·  shap 0.45  ·  joblib 1.3
matplotlib 3.8  ·  seaborn 0.13
jupyterlab 4.0  ·  kaggle 1.6
```

### TypeScript (Dashboard)
```
TypeScript 5.x (strict)  ·  D3.js 7.x (full library)
Vite 5.x (dev + build)  ·  Vanilla CSS with custom properties
```

**Not used** (intentional choices):
- ❌ React/Vue/Svelte — pure D3 to showcase low-level SVG control
- ❌ Tailwind/Bootstrap — vanilla CSS for full design control
- ❌ Recharts/Chart.js/Plotly — defeats the point of a D3-centric build
- ❌ Airflow/Prefect — overkill for a 2k-row single-machine pipeline
- ❌ MLflow tracking — joblib + JSON metadata is sufficient at this scale

---

## ✅ Reproducibility

- All paths resolved via `pathlib` from `SERVICE/config.py` — **zero hardcoded paths**
- `random_state=42` set throughout
- Dependencies pinned in `requirements.txt` and `package.json`
- Notebooks executable headlessly via `jupyter nbconvert --execute`
- Run reports JSON persisted per execution for full lineage
- Schema validation gates the pipeline — invalid data fails loud, not silent

---

## 📂 Dataset

**iFood Marketing Analytics** — 2,205 customers with demographics, spending behavior, campaign history, and response label.

- Source: [Kaggle — Marketing Data by Jack Daoud](https://www.kaggle.com/datasets/jackdaoud/marketing-data)
- Re-downloadable via `SERVICE/download_data.py` (requires Kaggle API token)
- Target variable: `Response` (binary, ~15% positive class)

---

## 📜 License

MIT — see [LICENSE](LICENSE) file.

---

## 👤 Author

**Paulo Andrade**
Portfolio project demonstrating end-to-end data engineering, ML, and visualization capabilities.
