import { useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { KpiCard } from "../components/KpiCard";
import {
  ComposedChart, Line, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, ReferenceLine
} from "recharts";
import data from "../data/forecast_data.json";

const COLORS: Record<string, string> = {
  Direct: "#10b981",
  Retail: "#06b6d4",
  Online: "#8b5cf6",
};

function buildChannelData(channel: string) {
  const hist = data.historical[channel as keyof typeof data.historical].map((r: any) => ({
    month: r.month,
    actual: r.sales,
    LightGBM: null as number | null,
    LinearRegression: null as number | null,
    upper: null as number | null,
    lower: null as number | null,
    type: "history",
  }));
  const fcast = data.forecast[channel as keyof typeof data.forecast].map((r: any) => ({
    month: r.month,
    actual: null as number | null,
    LightGBM: r.LightGBM,
    LinearRegression: r.LinearRegression,
    upper: r.upper,
    lower: r.lower,
    type: "forecast",
  }));
  return [...hist, ...fcast];
}

export default function Forecast() {
  const [activeChannel, setActiveChannel] = useState("Online");
  const chartData = buildChannelData(activeChannel);
  const kpi = data.kpis[activeChannel as keyof typeof data.kpis];

  return (
    <div>
      <PageHeader
        title="6-Month Sales Forecast"
        subtitle="LightGBM + Linear Regression · Confidence bands from cross-validation residuals"
        badge="Jan–Jun 2024"
        badgeColor="cyan"
      />

      {/* Channel selector */}
      <div className="flex gap-2 mb-6">
        {data.metadata.channels.map((ch) => (
          <button
            key={ch}
            onClick={() => setActiveChannel(ch)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
              activeChannel === ch
                ? "text-white border-transparent"
                : "text-[#8b949e] border-[#30363d] hover:text-white hover:border-[#8b949e]"
            }`}
            style={activeChannel === ch ? { backgroundColor: COLORS[ch] + "33", borderColor: COLORS[ch] } : {}}
          >
            {ch}
          </button>
        ))}
      </div>

      {/* KPIs for selected channel */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          title="Last Actual (Dec 2023)"
          value={`$${kpi.last_actual.toFixed(0)}K`}
          subtitle="Final historical month"
          color="emerald"
        />
        <KpiCard
          title="Forecast End (Jun 2024)"
          value={`$${kpi.forecast_end.toFixed(0)}K`}
          subtitle="LightGBM projection"
          color="cyan"
        />
        <KpiCard
          title="6-Mo Forecast Total"
          value={`$${kpi.forecast_6mo_total.toFixed(0)}K`}
          subtitle="Jan–Jun 2024 combined"
          color="violet"
        />
        <KpiCard
          title="Confidence Band"
          value={`±$${kpi.conf_band.toFixed(0)}K`}
          subtitle="1 std dev of CV residuals"
          color="orange"
        />
      </div>

      {/* Main forecast chart */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">
          {activeChannel} — Actuals vs. Forecast
        </div>
        <div className="text-xs text-[#8b949e] mb-4">
          History (solid line) · LightGBM forecast (dashed) · Confidence band (shaded) · Linear Regression (dotted)
        </div>
        <ResponsiveContainer width="100%" height={340}>
          <ComposedChart data={chartData}>
            <defs>
              <linearGradient id="confBand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={COLORS[activeChannel]} stopOpacity={0.2} />
                <stop offset="95%" stopColor={COLORS[activeChannel]} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
            <XAxis dataKey="month" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} interval={4} />
            <YAxis tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} tickFormatter={(v) => `$${v}K`} />
            <Tooltip
              contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any, name: string) => [v ? `$${Number(v).toFixed(0)}K` : "—", name]}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine x="2024-01" stroke="#30363d" strokeDasharray="4 4" label={{ value: "Forecast Start", fill: "#8b949e", fontSize: 10 }} />
            {/* Confidence band */}
            <Area dataKey="upper" fill="url(#confBand)" stroke="none" name="Upper Band" legendType="none" />
            <Area dataKey="lower" fill="#0d1117" stroke="none" name="Lower Band" legendType="none" />
            {/* Actuals */}
            <Line dataKey="actual" stroke={COLORS[activeChannel]} strokeWidth={2.5} dot={false} name="Actual" connectNulls={false} />
            {/* LightGBM forecast */}
            <Line dataKey="LightGBM" stroke={COLORS[activeChannel]} strokeWidth={2} strokeDasharray="6 3" dot={false} name="LightGBM Forecast" connectNulls={false} />
            {/* Linear Regression */}
            <Line dataKey="LinearRegression" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="3 3" dot={false} name="Linear Regression" connectNulls={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Forecast table */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
        <div className="text-sm font-semibold text-white mb-4">Forecast Values — {activeChannel}</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[#8b949e] text-xs border-b border-[#30363d]">
              <th className="text-left pb-2">Month</th>
              <th className="text-right pb-2">LightGBM</th>
              <th className="text-right pb-2">Linear Reg.</th>
              <th className="text-right pb-2">Lower Band</th>
              <th className="text-right pb-2">Upper Band</th>
            </tr>
          </thead>
          <tbody>
            {data.forecast[activeChannel as keyof typeof data.forecast].map((row: any, i: number) => (
              <tr key={i} className="border-b border-[#21262d] hover:bg-[#21262d] transition-colors">
                <td className="py-2 text-white font-mono">{row.month}</td>
                <td className="py-2 text-right text-emerald-400 font-medium">${row.LightGBM.toFixed(0)}K</td>
                <td className="py-2 text-right text-amber-400">${row.LinearRegression.toFixed(0)}K</td>
                <td className="py-2 text-right text-[#8b949e]">${row.lower.toFixed(0)}K</td>
                <td className="py-2 text-right text-[#8b949e]">${row.upper.toFixed(0)}K</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
