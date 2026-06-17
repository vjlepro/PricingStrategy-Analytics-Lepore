interface PageHeaderProps {
  title: string;
  subtitle: string;
  badge?: string;
  badgeColor?: string;
}

export function PageHeader({ title, subtitle, badge, badgeColor = "emerald" }: PageHeaderProps) {
  const badgeColors: Record<string, string> = {
    emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
    violet: "bg-violet-500/10 text-violet-400 border-violet-500/20",
    orange: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  };
  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 mb-2">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        {badge && (
          <span className={`text-xs px-2 py-1 rounded-full border font-medium ${badgeColors[badgeColor] || badgeColors.emerald}`}>
            {badge}
          </span>
        )}
      </div>
      <p className="text-sm text-[#8b949e]">{subtitle}</p>
    </div>
  );
}
