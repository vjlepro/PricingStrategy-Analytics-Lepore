import { KpiCard } from "../components/KpiCard";
import { PageHeader } from "../components/PageHeader";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, AreaChart, Area
} from "recharts";
import data from "../data/forecast_data.json";

const COLORS: Record<string, string> = {
  Direct: "#10b981",
  Retail: "#06b6d4",
  Online: "#8b5cf6",
};

// Build combined time series (history + forecast stub)
function buildTimeSeries() {
  const allMonths: Record<string, Record<string, number | string>> = {};
  const channels = data.metadata.channels;
  channels.forEach((ch) => {
    data.historical[ch as keyof typeof data.historical].forEach((row: any) => {
      if (!allMonths[row.month]) allMonths[row.month] = { month: row.month };
      allMonths[row.month][ch] = row.sales;
    });
  });
  return Object.values(allMonths).sort((a, b) =>
    String(a.month).localeCompare(String(b.month))
  );
}

const timeSeries = buildTimeSeries();

// Channel totals for donut-style bar
const channelTotals = data.metadata.channels.map((ch) => ({
  channel: ch,
  total: data.kpis[ch as keyof typeof data.kpis].total_36mo,
  growth: data.kpis[ch as keyof typeof data.kpis].growth_rate,
  forecast6mo: data.kpis[ch as keyof typeof data.kpis].forecast_6mo_total,
}));

const totalAll36 = channelTotals.reduce((s, c) => s + c.total, 0);
const totalForecast = channelTotals.reduce((s, c) => s + c.forecast6mo, 0);
const fastestGrowth = channelTotals.reduce((a, b) => (a.growth > b.growth ? a : b));

export default function Overview() {
  return (
    <div>
      <PageHeader
        title="Sales Channel Forecasting — Overview"
        subtitle="MLForecast + LightGBM · 3 channels · 36 months history · 6-month forward forecast"
        badge="2021–2024"
        badgeColor="emerald"
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          title="Total 36-Mo Revenue"
          value={`$${(totalAll36 / 1000).toFixed(1)}M`}
          subtitle="All channels combined"
          color="emerald"
        />
        <KpiCard
          title="6-Mo Forecast Total"
          value={`$${(totalForecast / 1000).toFixed(1)}M`}
          subtitle="LightGBM projection"
          trend="Across all channels"
          trendUp={true}
          color="cyan"
        />
        <KpiCard
          title="Fastest Growing"
          value={fastestGrowth.channel}
          subtitle={`+${fastestGrowth.growth.toFixed(2)}% / month avg`}
          trend="Online leading growth"
          trendUp={true}
          color="violet"
        />
        <KpiCard
          title="Channels Modeled"
          value="3"
          subtitle="Direct · Retail · Online"
          color="orange"
        />
      </div>

      {/* Main chart */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">Historical Monthly Sales by Channel</div>
        <div className="text-xs text-[#8b949e] mb-4">36 months · Jan 2021 – Dec 2023</div>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={timeSeries}>
            <defs>
              {data.metadata.channels.map((ch) => (
                <linearGradient key={ch} id={`grad-${ch}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS[ch]} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={COLORS[ch]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
            <XAxis dataKey="month" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} interval={5} />
            <YAxis tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} tickFormatter={(v) => `$${v}K`} />
            <Tooltip
              contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any) => [`$${Number(v).toFixed(0)}K`]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {data.metadata.channels.map((ch) => (
              <Area
                key={ch}
                type="monotone"
                dataKey={ch}
                stroke={COLORS[ch]}
                fill={`url(#grad-${ch})`}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Channel summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {channelTotals.map((ch) => (
          <div key={ch.channel} className="bg-[#161b22] border border-[#30363d] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold text-white">{ch.channel}</div>
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: COLORS[ch.channel] }}
              />
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8b949e]">36-Mo Total</span>
                <span className="text-white font-medium">${ch.total.toLocaleString()}K</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8b949e]">Avg Monthly Growth</span>
                <span className="text-emerald-400 font-medium">+{ch.growth.toFixed(2)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8b949e]">6-Mo Forecast</span>
                <span className="text-cyan-400 font-medium">${ch.forecast6mo.toLocaleString()}K</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
