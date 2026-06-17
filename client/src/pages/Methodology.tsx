import { PageHeader } from "../components/PageHeader";

const sections = [
  {
    title: "Sales Channel Forecast",
    badge: "MLForecast + LightGBM",
    badgeColor: "#10b981",
    scope: "Company-wide channel revenue: Direct, Retail, Online · $500K–$700K/month total",
    items: [
      { label: "Data", value: "36 months of synthetic monthly channel sales (Jan 2021 – Dec 2023)" },
      { label: "Model", value: "MLForecast with LightGBM + Linear Regression as comparison" },
      { label: "Features", value: "Lag-1, Lag-3, Lag-6, Rolling Mean (3mo, 6mo), Month of Year" },
      { label: "Validation", value: "Time-series cross-validation: 3 windows × 6-month horizon" },
      { label: "Output", value: "6-month forward forecast (Jan–Jun 2024) with confidence bands" },
      { label: "Winner", value: "Linear Regression — lower MAE across all 3 channels, confirming largely linear trend" },
    ],
    note: "The forecast covers the full sales channel mix, representing company-wide revenue across all product lines, all markets, and all channels. It is NOT limited to the 20 SKUs in the pricing model below.",
  },
  {
    title: "Price Elasticity Model",
    badge: "Log-Log OLS Regression",
    badgeColor: "#8b5cf6",
    scope: "Product sub-portfolio: 20 retail SKUs across 4 categories · ~$182K/month total",
    items: [
      { label: "Data", value: "720 observations: 20 SKUs × 36 monthly price-volume pairs" },
      { label: "Model", value: "Log-log OLS: ln(units) = α + β·ln(price) → β is the elasticity coefficient" },
      { label: "Interpretation", value: "β = −1.5 means a 10% price increase → 15% volume decrease" },
      { label: "Classification", value: "Inelastic (β > −1) · Elastic (−2.5 < β < −1) · Highly Elastic (β < −2.5)" },
      { label: "Price variation", value: "Simulated via trend inflation (+8% over 3yr), promotional discounts (−10–15%), and random noise" },
      { label: "R² range", value: "0.65–0.92 across SKUs — reflects realistic noise in retail price-volume relationships" },
    ],
    note: "This model is scoped to a product sub-portfolio and is analytically independent from the channel forecast. The ~$182K/month SKU revenue represents a subset of a larger product catalog — not total company revenue.",
  },
  {
    title: "Pricing Optimizer",
    badge: "Bounded Numerical Optimization",
    badgeColor: "#f59e0b",
    scope: "Optimal price per SKU within ±30–50% of current price · constrained by COGS floor",
    items: [
      { label: "Revenue optimizer", value: "Minimize −(price × units(price)) — finds price maximizing revenue given elasticity curve" },
      { label: "Profit optimizer", value: "Minimize −((price − COGS) × units(price)) — finds price maximizing gross profit" },
      { label: "Constraints", value: "Price floor: max(2× COGS, 70% of current) · Price ceiling: 150% of current" },
      { label: "Method", value: "scipy.optimize.minimize_scalar with bounded method (equivalent to golden-section search)" },
      { label: "Tradeoff curve", value: "Uniform price multiplier swept 0.6× to 1.8× across all SKUs simultaneously" },
      { label: "Key finding", value: "Most SKUs have elastic demand → lower prices increase both revenue and profit simultaneously" },
    ],
    note: "Revenue and profit optima coincide at the same price index because the portfolio is majority-elastic. In a portfolio with more inelastic SKUs, the revenue-optimal price would be higher than the profit-optimal price — creating a genuine tradeoff.",
  },
  {
    title: "How the Models Relate",
    badge: "Architecture Note",
    badgeColor: "#06b6d4",
    scope: "Two independent analytical views of the same business",
    items: [
      { label: "Channel Forecast", value: "Top-down view: total revenue by sales channel (Direct, Retail, Online)" },
      { label: "Pricing Model", value: "Bottom-up view: unit economics by SKU within one product sub-portfolio" },
      { label: "Relationship", value: "The SKU revenue (~$182K/mo) is a SUBSET of channel revenue (~$600K/mo). Pricing changes in the SKU portfolio would flow through to the channel forecast — but they are modeled independently here." },
      { label: "In production", value: "A full system would feed optimized SKU prices back into demand forecasts, adjusting channel-level revenue projections dynamically" },
      { label: "Portfolio", value: "Together, these two models demonstrate both macro channel planning and micro SKU-level price optimization — a complete revenue management toolkit" },
    ],
    note: null,
  },
];

export default function Methodology() {
  return (
    <div>
      <PageHeader
        title="Methodology & Model Architecture"
        subtitle="How the models work, what data they use, and how they relate to each other"
        badge="Documentation"
        badgeColor="cyan"
      />

      <div className="space-y-6">
        {sections.map((section, i) => (
          <div key={i} className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-base font-bold text-white">{section.title}</h2>
              <span className="text-xs px-2 py-0.5 rounded-full font-medium border"
                style={{
                  backgroundColor: section.badgeColor + "22",
                  color: section.badgeColor,
                  borderColor: section.badgeColor + "44"
                }}>
                {section.badge}
              </span>
            </div>
            <div className="text-xs text-[#8b949e] mb-4 font-medium">{section.scope}</div>

            <div className="space-y-2 mb-4">
              {section.items.map((item, j) => (
                <div key={j} className="flex gap-3 text-sm">
                  <span className="text-[#8b949e] w-36 flex-shrink-0 font-medium">{item.label}</span>
                  <span className="text-white">{item.value}</span>
                </div>
              ))}
            </div>

            {section.note && (
              <div className="p-3 bg-[#21262d] rounded-lg text-xs text-[#8b949e] border-l-2"
                style={{ borderColor: section.badgeColor }}>
                <strong className="text-white">Note: </strong>{section.note}
              </div>
            )}
          </div>
        ))}

        {/* Tech stack */}
        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
          <h2 className="text-base font-bold text-white mb-4">Tech Stack</h2>
          <div className="grid grid-cols-2 gap-4">
            {[
              { layer: "Forecasting", tools: "MLForecast · LightGBM · scikit-learn · scipy" },
              { layer: "Pricing Model", tools: "NumPy · pandas · scikit-learn OLS · scipy.optimize" },
              { layer: "Dashboard", tools: "React · Recharts · Tailwind CSS · Vite · TypeScript" },
              { layer: "Deployment", tools: "Vercel (permanent free hosting, auto-deploys on git push)" },
              { layer: "Notebook", tools: "Google Colab · Plotly · nbformat" },
              { layer: "Data", tools: "Synthetic · mirrors real retail/ERP schemas for production portability" },
            ].map((row, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-[#8b949e] w-28 flex-shrink-0 text-xs font-medium">{row.layer}</span>
                <span className="text-white text-xs">{row.tools}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
