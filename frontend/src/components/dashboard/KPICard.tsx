// KPI Card component with sparkline

import { Users, UserCheck, School, CalendarCheck, IndianRupee, Clock, ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { KPICardData } from "../../types";

interface KPICardProps {
  data: KPICardData;
}

const colorStyles = {
  blue: {
    bg: "bg-blue-50 text-blue-600",
    stroke: "#2563EB",
    fill: "rgba(37, 99, 235, 0.08)",
  },
  emerald: {
    bg: "bg-emerald-50 text-emerald-600",
    stroke: "#10B981",
    fill: "rgba(16, 185, 129, 0.08)",
  },
  purple: {
    bg: "bg-purple-50 text-purple-600",
    stroke: "#8B5CF6",
    fill: "rgba(139, 92, 246, 0.08)",
  },
  amber: {
    bg: "bg-amber-50 text-amber-600",
    stroke: "#F59E0B",
    fill: "rgba(245, 158, 11, 0.08)",
  },
  rose: {
    bg: "bg-rose-50 text-rose-600",
    stroke: "#EF4444",
    fill: "rgba(239, 68, 68, 0.08)",
  },
};

export function KPICard({ data }: KPICardProps) {
  const style = colorStyles[data.color] || colorStyles.blue;

  const getIcon = () => {
    switch (data.icon) {
      case "students": return <Users size={22} />;
      case "staff": return <UserCheck size={22} />;
      case "classes": return <School size={22} />;
      case "attendance": return <CalendarCheck size={22} />;
      case "fees": return <IndianRupee size={22} />;
      case "pending": return <Clock size={22} />;
      default: return <Users size={22} />;
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between h-full">
      <div className="flex items-start justify-between">
        <div className={`p-3 rounded-2xl ${style.bg} shrink-0`}>
          {getIcon()}
        </div>
        {/* Trend pill */}
        {data.trend && (
          <div className={`flex items-center gap-0.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
            data.trend_type === "up"
              ? "text-emerald-700 bg-emerald-50"
              : data.trend_type === "down"
              ? "text-rose-700 bg-rose-50"
              : "text-navy-600 bg-surface-100"
          }`}>
            {data.trend_type === "up" ? (
              <ArrowUpRight size={13} className="shrink-0" />
            ) : data.trend_type === "down" ? (
              <ArrowDownRight size={13} className="shrink-0" />
            ) : null}
            <span>{data.trend}</span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-end justify-between">
        <div>
          <h3 className="text-2xl sm:text-3xl font-bold text-navy-950 tracking-tight leading-none">
            {data.value}
          </h3>
          <p className="text-xs font-medium text-navy-500 mt-1">{data.title}</p>
          {data.subtitle && (
            <p className="text-[11px] text-navy-400 mt-0.5">{data.subtitle}</p>
          )}
        </div>

        {/* Decorative Sparkline SVG */}
        <div className="w-24 h-10 shrink-0">
          <svg viewBox="0 0 100 40" className="w-full h-full overflow-visible">
            <path
              d="M 0,35 Q 25,10 50,22 T 100,8"
              fill="none"
              stroke={style.stroke}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M 0,35 Q 25,10 50,22 T 100,8 L 100,40 L 0,40 Z"
              fill={style.fill}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
