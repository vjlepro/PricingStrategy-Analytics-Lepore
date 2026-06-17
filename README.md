# PricingStrategy-Analytics-Lepore

[![Live Dashboard](https://img.shields.io/badge/Live%20Dashboard-forecastiq--sales--pricing.vercel.app-0070f3?style=flat-square&logo=vercel&logoColor=white)](https://forecastiq-sales-pricing.vercel.app)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Vincent%20Lepore-0077B5?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/vincent-lepore-64873a58/)

A two-part analytics system combining **multi-channel sales forecasting** and **price elasticity / revenue optimization** — surfaced in a 7-page interactive React dashboard deployed on Vercel.

Built as a portfolio piece targeting Director / Manager-level analytics roles.

---

## Table of Contents

- [Live Demo](#live-demo)
- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Model Results](#model-results)
  - [Sales Channel Forecasting](#sales-channel-forecasting)
  - [Price Elasticity & Pricing Optimizer](#price-elasticity--pricing-optimizer)
- [Dashboard Pages](#dashboard-pages)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Related Repository](#related-repository)
- [Author](#author)

---

## Live Demo

**[https://forecastiq-sales-pricing.vercel.app](https://forecastiq-sales-pricing.vercel.app)**

The dashboard is fully interactive — toggle channels on the forecast page, switch between revenue-optimized and profit-optimized views in the pricing optimizer, and inspect per-SKU elasticity bands.

---

## Project Overview

This project delivers two independent analytical views of a simulated retail business:

| Module | Scope | Key Output |
|---|---|---|
| **Sales Channel Forecasting** | 3 channels × 36 months history | 6-month forward forecast with confidence bands |
| **Pricing Optimizer** | 20 SKUs × 36 months | Revenue vs. profit tradeoff, per-SKU optimal price |

> **Scope note:** The pricing model covers a sub-portfolio of 20 SKUs (~$182K/mo). The channel forecast captures company-wide revenue ($500–700K/mo per channel). These are independent analytical lenses — not directly additive figures.

Simulated data sources mirror real enterprise systems:
- **Salesforce** — sales transaction history by channel
- **ERP / NetSuite** — COGS and inventory unit costs per SKU
- **Google Analytics** — channel attribution and traffic trends

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         DATA SOURCES (Simulated)                    │
│   Salesforce (sales) · ERP/NetSuite (COGS/inventory) · GA (channel) │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        PYTHON PIPELINE                              │
│                                                                     │
│  ┌──────────────────────────┐   ┌─────────────────────────────────┐ │
│  │  FORECASTING MODULE      │   │  PRICING MODULE                 │ │
│  │                          │   │                                 │ │
│  │  • Feature engineering   │   │  • Elasticity estimation        │ │
│  │    (lags, month_of_year) │   │    (log-log OLS per SKU)        │ │
│  │  • MLForecast            │   │  • Revenue optimizer            │ │
│  │    ├── LightGBM          │   │    (scipy.optimize)             │ │
│  │    └── LinearRegression  │   │  • Profit optimizer             │ │
│  │  • Cross-validation      │   │  • Price floor / ceiling        │ │
│  │  • Confidence bands      │   │    constraints                  │ │
│  └──────────┬───────────────┘   └────────────────┬────────────────┘ │
│             │                                    │                  │
│             └──────────────┬───────────────────┘                   │
│                            ▼                                        │
│                  JSON / static data files                           │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      REACT DASHBOARD (Vite + TS)                    │
│                                                                     │
│  Overview · Forecast · Accuracy · Feature Importance               │
│  Price Elasticity · Pricing Optimizer · Methodology                │
│                                                                     │
│  Recharts · Tailwind CSS · Radix UI · wouter (routing)             │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
                    Vercel (Edge deployment)
```

---

## Model Results

### Sales Channel Forecasting

**Dataset:** 36 months (Jan 2021 – Dec 2023) across Direct, Retail, and Online channels.  
**Task:** 6-month forward forecast (Jan – Jun 2024) with uncertainty quantification.

#### Model Comparison

Two models were evaluated using time-series cross-validation:

| Model | Notes |
|---|---|
| **LinearRegression** | **Best performer** — wins on MAE across all three channels; data follows a largely linear trend |
| LightGBM | Tested for non-linear and interaction effects; useful signal on shorter horizons |

#### Top Predictive Features

| Feature | Importance Score | Description |
|---|---:|---|
| `month_of_year` | 67 | Captures seasonality |
| `lag6` | 59 | 6-month lagged revenue |
| `lag3` | 33 | 3-month lagged revenue |

#### Forecast Output (6-Month Totals)

| Channel | Last Actual Month | 6-Mo Forecast Total | Confidence Band (±) |
|---|---:|---:|---:|
| Direct | $743K | ~$4.1M | ±$67K |
| Retail | $506K | ~$3.0M | ±$83K |
| Online | $574K | ~$3.4M | ±$89K |

#### Historical Totals (36 Months)

| Channel | 36-Mo Revenue | Avg Monthly Growth |
|---|---:|---:|
| Direct | $22.86M | +1.05% |
| Retail | $13.92M | +1.46% |
| Online | $12.87M | +3.93% |

---

### Price Elasticity & Pricing Optimizer

**Dataset:** 20 retail SKUs × 36 months, 4 product categories.  
**Method:** Log-log OLS regression per SKU to estimate own-price elasticity; `scipy.optimize` for constrained revenue and profit maximization.

#### Elasticity Distribution

| Elasticity Segment | SKU Count | Pricing Implication |
|---|---:|---|
| Inelastic ( \|ε\| < 1 ) | 2 | Price increases raise revenue with minimal volume loss |
| Elastic ( 1 ≤ \|ε\| < 2 ) | 11 | Moderate sensitivity; pricing requires volume/margin tradeoff |
| Highly Elastic ( \|ε\| ≥ 2 ) | 7 | Price reductions may drive significant volume uplift |

#### Optimization Results (Monthly, 20-SKU Sub-Portfolio)

| Scenario | Monthly Revenue | Monthly Profit | vs. Current |
|---|---:|---:|---|
| **Current Pricing** | $181,878 | ~$125K | Baseline |
| **Revenue-Optimized** | $275,468 | — | **+51.5% revenue** |
| **Profit-Optimized** | — | $168,221 | **+34.5% margin improvement** |

#### Price Constraints Applied

- **Floor:** `max(2 × COGS, 70% of current price)`
- **Ceiling:** `150% of current price`

#### Product Categories

- Electronics · Apparel · Health & Wellness · Home & Garden

---

## Dashboard Pages

| Page | Key Visuals |
|---|---|
| **1. Overview** | KPI cards (total revenue, forecast total, growth rate), channel area charts, 36-month history |
| **2. 6-Month Forecast** | Channel toggle, actual vs. forecast line chart, shaded confidence bands |
| **3. Model Accuracy** | MAE / RMSE / MAPE side-by-side comparison, cross-validation fold results |
| **4. Feature Importance** | Horizontal bar chart, feature definitions and engineering notes |
| **5. Price Elasticity** | Elasticity bar chart by SKU, price–volume scatter plot, sortable SKU table |
| **6. Pricing Optimizer** | Revenue vs. profit tradeoff curve, current vs. optimal price bars, per-SKU recommendation table |
| **7. Methodology** | Model architecture narrative, data pipeline diagram, scope and assumptions notes |

---

## Tech Stack

### Python (Modeling)

| Library | Purpose |
|---|---|
| `mlforecast` | Unified forecasting framework with feature engineering and cross-validation |
| `lightgbm` | Gradient-boosted trees for non-linear patterns |
| `scikit-learn` | LinearRegression, metrics, preprocessing |
| `pandas` / `numpy` | Data manipulation and numerical computing |
| `scipy.optimize` | Constrained optimization for pricing |
| `statsmodels` | OLS regression for elasticity estimation |

### Frontend (Dashboard)

| Technology | Purpose |
|---|---|
| React 18 + TypeScript | Component framework |
| Vite | Build tooling |
| Tailwind CSS | Utility-first styling (dark navy theme) |
| Recharts | Charting library |
| Radix UI | Accessible UI primitives |
| `wouter` | Lightweight client-side routing |

### Infrastructure

| Tool | Purpose |
|---|---|
| Vercel | Edge deployment, CI/CD from GitHub |

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm or pnpm

### 1. Clone the Repository

```bash
git clone https://github.com/vjlepro/PricingStrategy-Analytics-Lepore.git
cd PricingStrategy-Analytics-Lepore
```

### 2. Run the Python Modeling Scripts

```bash
# Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate          # macOS / Linux
# .venv\Scripts\activate           # Windows

# Install dependencies
pip install mlforecast lightgbm scikit-learn pandas numpy scipy statsmodels

# Run forecasting model
python scripts/forecasting.py

# Run pricing optimizer
python scripts/pricing_optimizer.py
```

Output JSON files will be written to `client/src/data/` and consumed directly by the dashboard.

### 3. Run the React Dashboard Locally

```bash
# Install frontend dependencies
npm install

# Start the development server
npm run dev
```

Open [http://localhost:5000](http://localhost:5000) in your browser.

### 4. Build for Production

```bash
npm run build
```

The optimized bundle is output to `dist/`.

---

## Related Repository

The Jupyter / Google Colab notebook with full exploratory analysis, model diagnostics, and step-by-step forecasting walkthrough is available in the companion repository:

**[SalesChannelForecasting-Lepore](https://github.com/vjlepro/SalesChannelForecasting-Lepore)**

That notebook covers:
- Data generation and feature engineering methodology
- MLForecast cross-validation setup and fold visualization
- LightGBM vs. LinearRegression diagnostic plots
- Residual analysis and forecast uncertainty derivation

---

## Author

**Vincent Lepore** — Fort Lauderdale, FL

[![LinkedIn](https://img.shields.io/badge/LinkedIn-vincent--lepore--64873a58-0077B5?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/vincent-lepore-64873a58/)

Open to analytics leadership roles (Director / Manager) in revenue analytics, pricing strategy, and sales forecasting.

---

*MIT License — see [LICENSE](LICENSE) for details.*
