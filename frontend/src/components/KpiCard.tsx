interface KpiCardProps {
  title: string;
  value: string | number;
  sub?: string;
  color?: "navy" | "teal" | "emerald" | "amber";
  icon?: React.ReactNode;
}

const colorMap: Record<string, string> = {
  navy:    "bg-navy-50  text-navy-600  border-navy-200",
  teal:    "bg-teal-50  text-teal-600  border-teal-200",
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-200",
  amber:   "bg-amber-50  text-amber-600  border-amber-200",
};

export function KpiCard({ title, value, sub, color = "navy", icon }: KpiCardProps) {
  return (
    <div className={`card flex items-start gap-4 border ${colorMap[color]}`}>
      {icon && (
        <div className={`p-2 rounded-lg ${colorMap[color]}`}>{icon}</div>
      )}
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{title}</p>
        <p className="text-2xl font-bold text-navy-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-navy-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}
