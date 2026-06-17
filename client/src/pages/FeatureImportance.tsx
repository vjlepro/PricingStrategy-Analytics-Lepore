import { PageHeader } from "../components/PageHeader";
import { KpiCard } from "../components/KpiCard";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LabelList
} from "recharts";
import data from "../data/forecast_data.json";

const FEATURE_LABELS: Record<string, { label: string; description: string; category: string }> = {
  month: { label: "Month of Year", description: "Calendar month (1–12) — captures seasonality", category: "Calendar" },
  lag6: { label: "Lag 6 months", description: "Sales value from 6 months prior — long-term trend anchor", category: "Lag" },
  lag3: { label: "Lag 3 months", description: "Sales value from 3 months prior — medium-term momentum", category: "Lag" },
  lag1: { label: "Lag 1 month", description: "Previous month's sales — strongest short-term predictor", category: "Lag" },
  rolling_mean_lag3_window_size6: { label: "Rolling Avg (lag3, 6mo)", description: "6-month rolling mean anchored at lag3 — smoothed trend signal", category: "Transform" },
  rolling_mean_lag1_window_size3: { label: "Rolling Avg (lag1, 3mo)", description: "3-month rolling mean anchored at lag1 — recent momentum smoothed", category: "Transform" },
};

const CATEGORY_COLORS: Record<string, string> = {
  Calendar: "#8b5cf6",
  Lag: "#10b981",
  Transform: "#06b6d4",
};

const totalImportance = (data.feature_importance as any[]).reduce((s: number, r: any) => s + r.Importance, 0);

const enriched = (data.feature_importance as any[]).map((r: any) => ({
  ...r,
  meta: FEATURE_LABELS[r.Feature] || { label: r.Feature, description: "", category: "Other" },
  pct: ((r.Importance / totalImportance) * 100).toFixed(1),
}));

const topFeature = enriched[0];

export default function FeatureImportance() {
  return (
    <div>
      <PageHeader
        title="Feature Importance"
        subtitle="LightGBM lag-based feature contributions — what drives the forecast"
        badge="LightGBM"
        badgeColor="emerald"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          title="Top Feature"
          value={FEATURE_LABELS[topFeature.Feature]?.label || topFeature.Feature}
          subtitle={`${topFeature.pct}% of total importance`}
          color="emerald"
        />
        <KpiCard
          title="Total Features"
          value="6"
          subtitle="Lags + rolling means + calendar"
          color="cyan"
        />
        <KpiCard
          title="Lag Features"
          value="3"
          subtitle="Lag 1, Lag 3, Lag 6"
          color="violet"
        />
        <KpiCard
          title="Seasonality Signal"
          value={`${enriched.find((r) => r.Feature === "month")?.pct || "—"}%`}
          subtitle="Month of year importance"
          color="orange"
        />
      </div>

      {/* Main importance chart */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">Feature Importance — LightGBM</div>
        <div className="text-xs text-[#8b949e] mb-4">
          Importance score from the fitted LightGBM model. Higher = more influence on forecast.
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={enriched} layout="vertical" margin={{ left: 160 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" horizontal={false} />
            <XAxis type="number" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} />
            <YAxis
              type="category"
              dataKey="meta.label"
              tick={{ fill: "#8b949e", fontSize: 11 }}
              tickLine={false}
              width={155}
            />
            <Tooltip
              contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any, _: any, props: any) => [
                `Score: ${v} (${props.payload.pct}%)`,
                props.payload.meta.label,
              ]}
            />
            <Bar dataKey="Importance" radius={[0, 4, 4, 0]}>
              {enriched.map((entry, i) => (
                <Cell key={i} fill={CATEGORY_COLORS[entry.meta.category] || "#8b5cf6"} />
              ))}
              <LabelList
                dataKey="pct"
                position="right"
                formatter={(v: any) => `${v}%`}
                style={{ fill: "#8b949e", fontSize: 10 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        {/* Legend */}
        <div className="flex gap-4 mt-4 justify-center">
          {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
            <div key={cat} className="flex items-center gap-1.5 text-xs text-[#8b949e]">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
              {cat}
            </div>
          ))}
        </div>
      </div>

      {/* Feature description table */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
        <div className="text-sm font-semibold text-white mb-4">Feature Definitions</div>
        <div className="space-y-3">
          {enriched.map((f, i) => (
            <div key={i} className="flex items-start gap-4 p-3 bg-[#21262d] rounded-lg">
              <div
                className="w-1.5 self-stretch rounded-full flex-shrink-0 mt-0.5"
                style={{ backgroundColor: CATEGORY_COLORS[f.meta.category] }}
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-sm font-medium text-white">{f.meta.label}</span>
                  <span
                    className="text-xs px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: CATEGORY_COLORS[f.meta.category] + "22",
                      color: CATEGORY_COLORS[f.meta.category],
                    }}
                  >
                    {f.meta.category}
                  </span>
                </div>
                <p className="text-xs text-[#8b949e]">{f.meta.description}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-bold text-white">{f.Importance}</div>
                <div className="text-xs text-[#8b949e]">{f.pct}%</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-xs text-[#8b949e] p-3 bg-[#0d1117] rounded-lg border border-[#30363d]">
          <strong className="text-white">Key insight:</strong> Month of year and lag-6 are the top two drivers,
          suggesting the model captures both a mild seasonal pattern and long-range trend momentum.
          Lag-1 (most recent month) ranks 5th — meaning recent performance alone isn't enough; historical
          context matters more for this business.
        </div>
      </div>
    </div>
  );
}
