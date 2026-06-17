import { PageHeader } from "../components/PageHeader";
import { KpiCard } from "../components/KpiCard";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";
import data from "../data/forecast_data.json";

const MODEL_COLORS: Record<string, string> = {
  LightGBM: "#10b981",
  LinearRegression: "#06b6d4",
};

// Best model per channel
const bestPerChannel = data.metadata.channels.map((ch) => {
  const rows = data.cv_results.filter((r: any) => r.Channel === ch);
  const best = rows.reduce((a: any, b: any) => (a.MAE < b.MAE ? a : b));
  return { channel: ch, model: best.Model, mae: best.MAE, mape: best.MAPE };
});

const avgLGBM_MAE = (data.cv_results.filter((r: any) => r.Model === "LightGBM")
  .reduce((s: number, r: any) => s + r.MAE, 0) / 3).toFixed(1);
const avgLR_MAE = (data.cv_results.filter((r: any) => r.Model === "LinearRegression")
  .reduce((s: number, r: any) => s + r.MAE, 0) / 3).toFixed(1);

// Radar data
const radarData = data.metadata.channels.map((ch) => {
  const lgbm = data.cv_results.find((r: any) => r.Channel === ch && r.Model === "LightGBM") as any;
  const lr = data.cv_results.find((r: any) => r.Channel === ch && r.Model === "LinearRegression") as any;
  return {
    channel: ch,
    LightGBM_MAE: lgbm?.MAE,
    LR_MAE: lr?.MAE,
  };
});

export default function Accuracy() {
  return (
    <div>
      <PageHeader
        title="Model Accuracy & Validation"
        subtitle="Time-series cross-validation · 3 windows · 6-month horizon per window · MAE, RMSE, MAPE"
        badge="CV Results"
        badgeColor="violet"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <KpiCard
          title="CV Windows"
          value="3"
          subtitle="Sequential time-series splits"
          color="emerald"
        />
        <KpiCard
          title="Avg LightGBM MAE"
          value={`$${avgLGBM_MAE}K`}
          subtitle="Across all channels"
          color="cyan"
        />
        <KpiCard
          title="Avg Linear MAE"
          value={`$${avgLR_MAE}K`}
          subtitle="Across all channels"
          color="violet"
        />
        <KpiCard
          title="Best Model"
          value="Linear Reg."
          subtitle="Lower MAE on all channels"
          color="orange"
        />
      </div>

      {/* MAE comparison chart */}
      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
          <div className="text-sm font-semibold text-white mb-1">MAE by Channel & Model</div>
          <div className="text-xs text-[#8b949e] mb-4">Mean Absolute Error — lower is better</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.cv_results as any[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis dataKey="Channel" tick={{ fill: "#8b949e", fontSize: 11 }} tickLine={false} />
              <YAxis tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {Object.keys(MODEL_COLORS).map((model) => (
                <Bar
                  key={model}
                  dataKey="MAE"
                  name={model}
                  fill={MODEL_COLORS[model]}
                  radius={[4, 4, 0, 0]}
                  data={(data.cv_results as any[]).filter((r) => r.Model === model)}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
          <div className="text-sm font-semibold text-white mb-1">MAPE by Channel & Model</div>
          <div className="text-xs text-[#8b949e] mb-4">Mean Absolute Percentage Error — lower is better</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.cv_results as any[]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
              <XAxis dataKey="Channel" tick={{ fill: "#8b949e", fontSize: 11 }} tickLine={false} />
              <YAxis tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip
                contentStyle={{ backgroundColor: "#161b22", border: "1px solid #30363d", borderRadius: 8 }}
                formatter={(v: any) => [`${v}%`]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {Object.keys(MODEL_COLORS).map((model) => (
                <Bar
                  key={model}
                  dataKey="MAPE"
                  name={model}
                  fill={MODEL_COLORS[model]}
                  radius={[4, 4, 0, 0]}
                  data={(data.cv_results as any[]).filter((r) => r.Model === model)}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Full results table */}
      <div className="bg-[#161b22] border border-[#30363d] rounded-xl p-6">
        <div className="text-sm font-semibold text-white mb-4">Full Cross-Validation Results</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[#8b949e] text-xs border-b border-[#30363d]">
              <th className="text-left pb-2">Channel</th>
              <th className="text-left pb-2">Model</th>
              <th className="text-right pb-2">MAE ($K)</th>
              <th className="text-right pb-2">RMSE ($K)</th>
              <th className="text-right pb-2">MAPE (%)</th>
              <th className="text-right pb-2">Verdict</th>
            </tr>
          </thead>
          <tbody>
            {(data.cv_results as any[]).map((row, i) => {
              const isWinner = bestPerChannel.find((b) => b.channel === row.Channel && b.model === row.Model);
              return (
                <tr key={i} className="border-b border-[#21262d] hover:bg-[#21262d] transition-colors">
                  <td className="py-2 text-white font-medium">{row.Channel}</td>
                  <td className="py-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      row.Model === "LightGBM"
                        ? "bg-emerald-500/10 text-emerald-400"
                        : "bg-cyan-500/10 text-cyan-400"
                    }`}>
                      {row.Model}
                    </span>
                  </td>
                  <td className="py-2 text-right text-white font-mono">{row.MAE}</td>
                  <td className="py-2 text-right text-white font-mono">{row.RMSE}</td>
                  <td className="py-2 text-right text-white font-mono">{row.MAPE}%</td>
                  <td className="py-2 text-right">
                    {isWinner ? (
                      <span className="text-xs text-emerald-400 font-medium">✓ Best</span>
                    ) : (
                      <span className="text-xs text-[#8b949e]">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-4 text-xs text-[#8b949e] p-3 bg-[#21262d] rounded-lg">
          <strong className="text-white">Note:</strong> Linear Regression outperforms LightGBM on MAE across all channels,
          indicating the underlying sales trend is largely linear. LightGBM's complexity provides minimal benefit for this
          dataset — a finding that supports using the simpler model for production planning.
        </div>
      </div>
    </div>
  );
}
