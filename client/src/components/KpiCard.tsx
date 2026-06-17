interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendUp?: boolean;
  color?: string;
}

export function KpiCard({ title, value, subtitle, trend, trendUp, color = "emerald" }: KpiCardProps) {
  const colorMap: Record<string, string> = {
    emerald: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400",
    cyan: "from-cyan-500/10 to-cyan-500/5 border-cyan-500/20 text-cyan-400",
    violet: "from-violet-500/10 to-violet-500/5 border-violet-500/20 text-violet-400",
    orange: "from-orange-500/10 to-orange-500/5 border-orange-500/20 text-orange-400",
    pink: "from-pink-500/10 to-pink-500/5 border-pink-500/20 text-pink-400",
    blue: "from-blue-500/10 to-blue-500/5 border-blue-500/20 text-blue-400",
  };
  const cls = colorMap[color] || colorMap.emerald;

  return (
    <div className={`bg-gradient-to-br ${cls} border rounded-xl p-5`}>
      <div className="text-xs text-[#8b949e] uppercase tracking-wider mb-2">{title}</div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      {subtitle && <div className="text-xs text-[#8b949e]">{subtitle}</div>}
      {trend && (
        <div className={`text-xs font-medium mt-2 ${trendUp ? "text-emerald-400" : "text-red-400"}`}>
          {trendUp ? "▲" : "▼"} {trend}
        </div>
      )}
    </div>
  );
}
