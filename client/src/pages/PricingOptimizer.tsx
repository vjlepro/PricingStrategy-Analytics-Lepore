import { useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { KpiCard } from "../components/KpiCard";
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend, BarChart, Cell
} from "recharts";
import pData from "../data/pricing_data.json";

const CAT_COLORS: Record<string, string> = {
  Electronics: "#10b981",
  Apparel:     "#8b5cf6",
  Health:      "#06b6d4",
  Home:        "#f59e0b",
};

const elasticity = pData.elasticity as any[];
const summary    = pData.summary as any;
const tradeoff   = pData.tradeoff_curve as any[];

export default function PricingOptimizer() {
  const [view, setView] = useState<"revenue" | "profit">("revenue");

  // Waterfall: current vs rev-optimized per SKU (top 10 by lift)
  const waterfallData = [...elasticity]
    .sort((a, b) => b.revenue_lift_pct - a.revenue_lift_pct)
    .slice(0, 10)
    .map((s) => ({
      sku: s.sku_name.substring(0, 18),
      current_price: s.current_avg_price,
      optimal_price: view === "revenue" ? s.rev_optimal_price : s.profit_optimal_price,
      current_revenue: s.avg_monthly_revenue,
      optimized_revenue: view === "revenue" ? s.rev_opt_monthly_revenue : s.profit_opt_monthly_revenue,
      lift_pct: view === "revenue" ? s.revenue_lift_pct : s.profit_lift_pct,
      category: s.category,
    }));

  // Per-SKU price comparison bars
  const priceCompare = elasticity.map((s) => ({
    sku: s.sku_name.substring(0, 14),
    Current: s.current_avg_price,
    "Rev Optimal": s.rev_optimal_price,
    "Profit Optimal": s.profit_optimal_price,
    category: s.category,
  }));

  const revLift  = summary.portfolio_rev_lift_pct;
  const profLift = summary.portfolio_profit_lift_pct;

  return (
    <div>
      <PageHeader
        title="Pricing Optimizer"
        subtitle="Revenue & profit maximization via elasticity curves · SLSQP-style bounded optimization per SKU"
        badge="Optimizer"
        badgeColor="orange"
      />

      {/* Scope note */}
      <div className="mb-6 p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg text-xs text-amber-400">
        <strong>Scope:</strong> {summary.scope_note}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard title="Current Monthly Rev" value={`$${(summary.total_current_monthly_revenue/1000).toFixed(0)}K`}
          subtitle="20-SKU portfolio average" color="emerald" />
        <KpiCard title="Rev-Optimized" value={`$${(summary.total_rev_optimized_revenue/1000).toFixed(0)}K`}
          subtitle={`+${revLift}% vs current`} trend={`+${revLift}% uplift`} trendUp={true} color="cyan" />
        <KpiCard title="Current Monthly Profit" value={`$${(summary.total_current_monthly_profit/1000).toFixed(0)}K`}
          subtitle="After COGS" color="violet" />
        <KpiCard title="Profit-Optimized" value={`$${(summary.total_profit_optimized_profit/1000).toFixed(0)}K`}
          subtitle={`+${profLift}% vs current`} trend={`+${profLift}% uplift`} trendUp={true} color="orange" />
      </div>

      {/* Tradeoff curve */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">Revenue vs. Profit Tradeoff Curve</div>
        <div className="text-xs text-[#8b949e] mb-4">
          Portfolio-level revenue and profit at uniform price multipliers · Dashed lines = optimal points
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={tradeoff}>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
            <XAxis dataKey="price_index" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false}
              label={{ value: "Price Index (100 = current avg)", fill: "#8b949e", fontSize: 10, position: "insideBottom", offset: -5 }} />
            <YAxis tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false}
              tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
            <Tooltip contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any, name: string) => [`$${Number(v).toLocaleString()}`, name]} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine x={summary.max_rev_price_index} stroke="#10b981" strokeDasharray="4 3"
              label={{ value: "Max Rev", fill: "#10b981", fontSize: 9 }} />
            <ReferenceLine x={summary.max_profit_price_index} stroke="#f59e0b" strokeDasharray="4 3"
              label={{ value: "Max Profit", fill: "#f59e0b", fontSize: 9 }} />
            <Line type="monotone" dataKey="total_revenue" stroke="#10b981" strokeWidth={2.5}
              dot={false} name="Total Revenue" />
            <Line type="monotone" dataKey="total_profit" stroke="#f59e0b" strokeWidth={2.5}
              dot={false} name="Total Profit" />
          </ComposedChart>
        </ResponsiveContainer>
        <div className="mt-3 text-xs text-[#8b949e] p-3 bg-[#21262d] rounded-lg">
          <strong className="text-white">Key insight:</strong> Revenue and profit peak at the same price index
          ({summary.max_rev_price_index}) for this portfolio because most SKUs are elastic —
          lower prices drive enough volume to increase both revenue and profit simultaneously.
          The gap between the two lines represents COGS, which stays proportional across price levels.
        </div>
      </div>

      {/* View toggle + top lifts */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm text-[#8b949e]">Optimize for:</span>
        {(["revenue", "profit"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border capitalize ${
              view === v
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : "text-[#8b949e] border-[#30363d] hover:text-white"
            }`}>
            {v === "revenue" ? "Revenue Max" : "Profit Max"}
          </button>
        ))}
      </div>

      {/* Top 10 revenue lifts */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">
          Top 10 SKUs — {view === "revenue" ? "Revenue" : "Profit"} Lift at Optimal Price
        </div>
        <div className="text-xs text-[#8b949e] mb-4">
          Current monthly {view} vs. {view}-optimized monthly {view} per SKU
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={waterfallData} layout="vertical" margin={{ left: 145 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" horizontal={false} />
            <XAxis type="number" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false}
              tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
            <YAxis type="category" dataKey="sku" tick={{ fill: "#8b949e", fontSize: 10 }}
              tickLine={false} width={140} />
            <Tooltip contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any, name: string) => [`$${Number(v).toLocaleString()}`, name]} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="current_revenue" name="Current" fill="#30363d" radius={[0, 4, 4, 0]} />
            <Bar dataKey="optimized_revenue" name="Optimized" radius={[0, 4, 4, 0]}>
              {waterfallData.map((entry, i) => (
                <Cell key={i} fill={CAT_COLORS[entry.category]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Full SKU recommendation table */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
        <div className="text-sm font-semibold text-white mb-4">Full SKU Pricing Recommendations</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[#8b949e] border-b border-[#30363d]">
                <th className="text-left pb-2">SKU</th>
                <th className="text-right pb-2">Current Price</th>
                <th className="text-right pb-2">Rev Optimal</th>
                <th className="text-right pb-2">Profit Optimal</th>
                <th className="text-right pb-2">Rev Lift</th>
                <th className="text-right pb-2">Profit Lift</th>
                <th className="text-left pb-2 pl-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {elasticity.map((sku: any, i: number) => {
                const action = sku.rev_optimal_price < sku.current_avg_price
                  ? { label: "↓ Lower", color: "#06b6d4" }
                  : { label: "↑ Raise", color: "#10b981" };
                return (
                  <tr key={i} className="border-b border-[#21262d] hover:bg-[#21262d]">
                    <td className="py-1.5 text-white font-medium">{sku.sku_name}</td>
                    <td className="py-1.5 text-right font-mono text-white">${sku.current_avg_price}</td>
                    <td className="py-1.5 text-right font-mono text-emerald-400">${sku.rev_optimal_price}</td>
                    <td className="py-1.5 text-right font-mono text-amber-400">${sku.profit_optimal_price}</td>
                    <td className="py-1.5 text-right font-mono"
                      style={{ color: sku.revenue_lift_pct >= 0 ? "#10b981" : "#ef4444" }}>
                      {sku.revenue_lift_pct >= 0 ? "+" : ""}{sku.revenue_lift_pct}%
                    </td>
                    <td className="py-1.5 text-right font-mono"
                      style={{ color: sku.profit_lift_pct >= 0 ? "#10b981" : "#ef4444" }}>
                      {sku.profit_lift_pct >= 0 ? "+" : ""}{sku.profit_lift_pct}%
                    </td>
                    <td className="py-1.5 pl-3">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                        style={{ backgroundColor: action.color + "22", color: action.color }}>
                        {action.label} Price
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
