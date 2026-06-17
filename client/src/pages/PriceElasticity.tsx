import { useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { KpiCard } from "../components/KpiCard";
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Cell, ReferenceLine, Legend
} from "recharts";
import pData from "../data/pricing_data.json";

const CAT_COLORS: Record<string, string> = {
  Electronics: "#10b981",
  Apparel:     "#8b5cf6",
  Health:      "#06b6d4",
  Home:        "#f59e0b",
};

const CLASS_COLORS: Record<string, string> = {
  Inelastic:       "#10b981",
  Elastic:         "#f59e0b",
  "Highly Elastic":"#ef4444",
};

const elasticity = pData.elasticity as any[];
const summary    = pData.summary as any;

export default function PriceElasticity() {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const categories = ["All", ...summary.categories];

  const filtered = activeCategory === "All"
    ? elasticity
    : elasticity.filter((s) => s.category === activeCategory);

  // Bar chart data sorted by elasticity
  const barData = [...filtered].sort((a, b) => a.elasticity - b.elasticity);

  // Scatter: price vs units
  const scatterData = (pData.price_scatter as any[])
    .filter((r) => activeCategory === "All" || r.category === activeCategory)
    .slice(0, 200);

  return (
    <div>
      <PageHeader
        title="Price Elasticity Analysis"
        subtitle="Log-log OLS regression per SKU · 36 months of price-volume observations · 20 retail SKUs"
        badge="Elasticity Model"
        badgeColor="violet"
      />

      {/* Scope note */}
      <div className="mb-6 p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg text-xs text-amber-400">
        <strong>Scope:</strong> {summary.scope_note}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard title="Total SKUs" value="20" subtitle="Across 4 categories" color="emerald" />
        <KpiCard title="Inelastic SKUs" value={String(summary.inelastic_count)}
          subtitle="Raise price → revenue up" color="cyan" />
        <KpiCard title="Elastic SKUs" value={String(summary.elastic_count)}
          subtitle="Price-sensitive demand" color="violet" />
        <KpiCard title="Highly Elastic" value={String(summary.highly_elastic_count)}
          subtitle="Strong volume response" color="orange" />
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-6">
        {categories.map((cat) => (
          <button key={cat} onClick={() => setActiveCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              activeCategory === cat
                ? "text-white border-transparent bg-violet-500/20 border-violet-500/40"
                : "text-[#8b949e] border-[#30363d] hover:text-white"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Elasticity bar chart */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">Price Elasticity by SKU</div>
        <div className="text-xs text-[#8b949e] mb-4">
          Elasticity &gt; −1 = Inelastic (raise price) · −1 to −2.5 = Elastic · &lt; −2.5 = Highly Elastic (lower price)
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={barData} layout="vertical" margin={{ left: 160 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" horizontal={false} />
            <XAxis type="number" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false}
              domain={[-4, 0]} />
            <YAxis type="category" dataKey="sku_name" tick={{ fill: "#8b949e", fontSize: 10 }}
              tickLine={false} width={155} />
            <Tooltip contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any, _: any, props: any) => [
                `Elasticity: ${v} (${props.payload.classification})`,
                props.payload.sku_name
              ]} />
            <ReferenceLine x={-1}   stroke="#10b981" strokeDasharray="4 3" label={{ value: "Inelastic", fill: "#10b981", fontSize: 9, position: "top" }} />
            <ReferenceLine x={-2.5} stroke="#ef4444" strokeDasharray="4 3" label={{ value: "Highly Elastic", fill: "#ef4444", fontSize: 9, position: "top" }} />
            <Bar dataKey="elasticity" radius={[0, 4, 4, 0]}>
              {barData.map((entry, i) => (
                <Cell key={i} fill={CLASS_COLORS[entry.classification]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        {/* Legend */}
        <div className="flex gap-4 mt-3 justify-center">
          {Object.entries(CLASS_COLORS).map(([cls, color]) => (
            <div key={cls} className="flex items-center gap-1.5 text-xs text-[#8b949e]">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
              {cls}
            </div>
          ))}
        </div>
      </div>

      {/* Price vs Units scatter */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6 mb-6">
        <div className="text-sm font-semibold text-white mb-1">Price vs. Units Sold — All Observations</div>
        <div className="text-xs text-[#8b949e] mb-4">
          Each dot = one SKU-month observation · Downward slope confirms negative elasticity
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
            <XAxis dataKey="price" name="Price" tick={{ fill: "#8b949e", fontSize: 10 }}
              tickLine={false} tickFormatter={(v) => `$${v}`} label={{ value: "Price ($)", fill: "#8b949e", fontSize: 10, position: "insideBottom", offset: -5 }} />
            <YAxis dataKey="units" name="Units" tick={{ fill: "#8b949e", fontSize: 10 }}
              tickLine={false} label={{ value: "Units Sold", fill: "#8b949e", fontSize: 10, angle: -90, position: "insideLeft" }} />
            <Tooltip cursor={{ strokeDasharray: "3 3" }}
              contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              formatter={(v: any, name: string) => [name === "Price" ? `$${v}` : v, name]} />
            {summary.categories.map((cat: string) => (
              <Scatter key={cat} name={cat}
                data={scatterData.filter((r) => r.category === cat)}
                fill={CAT_COLORS[cat]} opacity={0.6} />
            ))}
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* SKU detail table */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
        <div className="text-sm font-semibold text-white mb-4">SKU Elasticity Detail</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-[#8b949e] border-b border-[#30363d]">
                <th className="text-left pb-2">SKU</th>
                <th className="text-left pb-2">Category</th>
                <th className="text-right pb-2">Avg Price</th>
                <th className="text-right pb-2">Elasticity</th>
                <th className="text-right pb-2">R²</th>
                <th className="text-left pb-2 pl-3">Classification</th>
                <th className="text-left pb-2">Recommendation</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((sku: any, i: number) => (
                <tr key={i} className="border-b border-[#21262d] hover:bg-[#21262d]">
                  <td className="py-1.5 text-white font-medium">{sku.sku_name}</td>
                  <td className="py-1.5">
                    <span className="px-1.5 py-0.5 rounded text-[10px]"
                      style={{ backgroundColor: CAT_COLORS[sku.category] + "22", color: CAT_COLORS[sku.category] }}>
                      {sku.category}
                    </span>
                  </td>
                  <td className="py-1.5 text-right text-white font-mono">${sku.current_avg_price}</td>
                  <td className="py-1.5 text-right font-mono font-bold"
                    style={{ color: CLASS_COLORS[sku.classification] }}>
                    {sku.elasticity}
                  </td>
                  <td className="py-1.5 text-right text-[#8b949e] font-mono">{sku.r2}</td>
                  <td className="py-1.5 pl-3">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                      style={{ backgroundColor: CLASS_COLORS[sku.classification] + "22", color: CLASS_COLORS[sku.classification] }}>
                      {sku.classification}
                    </span>
                  </td>
                  <td className="py-1.5 text-[#8b949e]">{sku.classification_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
