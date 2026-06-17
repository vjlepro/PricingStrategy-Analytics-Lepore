import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, TrendingUp, CheckCircle,
  BarChart2, Tag, Sliders, BookOpen,
} from "lucide-react";

const navSections = [
  {
    label: "FORECASTING",
    items: [
      { path: "/",         icon: LayoutDashboard, label: "Overview" },
      { path: "/forecast", icon: TrendingUp,      label: "6-Month Forecast" },
      { path: "/accuracy", icon: CheckCircle,     label: "Model Accuracy" },
      { path: "/features", icon: BarChart2,       label: "Feature Importance" },
    ],
  },
  {
    label: "PRICING",
    items: [
      { path: "/elasticity", icon: Tag,     label: "Price Elasticity" },
      { path: "/optimizer",  icon: Sliders, label: "Pricing Optimizer" },
    ],
  },
  {
    label: "DOCS",
    items: [
      { path: "/methodology", icon: BookOpen, label: "Methodology" },
    ],
  },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="fixed left-0 top-0 h-full w-64 bg-[#161b22] border-r border-[#30363d] flex flex-col z-10">
      {/* Logo */}
      <div className="p-6 border-b border-[#30363d]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="font-bold text-white text-sm">ForecastIQ</div>
            <div className="text-[10px] text-[#8b949e]">Sales · Pricing Intelligence</div>
          </div>
        </div>
      </div>

      {/* Nav sections */}
      <nav className="flex-1 p-4 space-y-5 overflow-y-auto">
        {navSections.map((section) => (
          <div key={section.label}>
            <div className="text-[10px] font-semibold text-[#8b949e] uppercase tracking-wider px-3 mb-2">
              {section.label}
            </div>
            <div className="space-y-0.5">
              {section.items.map(({ path, icon: Icon, label }) => {
                const active = location === path;
                return (
                  <Link key={path} href={path}>
                    <a className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all cursor-pointer ${
                      active
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : "text-[#8b949e] hover:text-white hover:bg-[#21262d]"
                    }`}>
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      {label}
                    </a>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-[#30363d]">
        <div className="text-[10px] text-[#8b949e] text-center">
          Vincent Lepore · ForecastIQ Portfolio
          <br />
          MLForecast · LightGBM · Price Elasticity
        </div>
      </div>
    </div>
  );
}
