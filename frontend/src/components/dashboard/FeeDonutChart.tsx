// Responsive Fee Collection Donut Chart with high-contrast split labels and percentages

import { useState } from "react";
import { IndianRupee, ChevronDown } from "lucide-react";

interface FeeDonutChartProps {
  collected?: number;
  pending?: number;
  total?: number;
  percentage?: number;
}

export function FeeDonutChart({
  collected = 1248000,
  pending = 352000,
  total = 1600000,
  percentage = 78,
}: FeeDonutChartProps) {
  const [period, setPeriod] = useState("This Month");

  // SVG Donut calculation
  const size = 160;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const pendingPercentage = Math.max(0, 100 - percentage);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <IndianRupee size={18} />
          </div>
          <div>
            <h3 className="font-bold text-navy-900 text-sm sm:text-base leading-tight">Fee Collection Overview</h3>
            <p className="text-[11px] text-navy-400 mt-0.5">Real-time tuition & transport collection</p>
          </div>
        </div>

        {/* Period Selector */}
        <div className="relative">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="text-xs font-semibold text-navy-700 bg-surface-50 border border-surface-200 rounded-lg px-2.5 py-1.5 pr-7 appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-navy-300"
          >
            <option>This Month</option>
            <option>Quarter 1</option>
            <option>Annual Plan</option>
          </select>
          <ChevronDown size={14} className="absolute right-2 top-2 text-navy-400 pointer-events-none" />
        </div>
      </div>

      {/* Donut and Legend row */}
      <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-2">
        {/* SVG Donut Ring */}
        <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90 transform" viewBox={`0 0 ${size} ${size}`}>
            {/* Background Circle (Pending / Remainder) */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#FED7AA"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Foreground Arc (Collected) */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#10B981"
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-out"
            />
          </svg>

          {/* Center Text with High Contrast */}
          <div className="absolute text-center">
            <span className="text-3xl font-black text-navy-950 tracking-tight leading-none block">
              {percentage}%
            </span>
            <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider block mt-1">
              Collected
            </span>
          </div>
        </div>

        {/* High-Readability Legend with Clear Percentages */}
        <div className="space-y-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-3.5 h-3.5 rounded-md bg-emerald-500 shrink-0 shadow-2xs" />
            <div>
              <p className="text-xs font-bold text-navy-800">
                Collected <span className="text-emerald-700 font-extrabold">({percentage}%)</span>
              </p>
              <p className="text-sm font-extrabold text-navy-950 font-mono">{formatCurrency(collected)}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="w-3.5 h-3.5 rounded-md bg-amber-400 shrink-0 shadow-2xs" />
            <div>
              <p className="text-xs font-bold text-navy-800">
                Pending <span className="text-amber-700 font-extrabold">({pendingPercentage}%)</span>
              </p>
              <p className="text-sm font-extrabold text-navy-950 font-mono">{formatCurrency(pending)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Demand summary banner */}
      <div className="mt-2 p-3 bg-surface-50 rounded-xl border border-surface-200/80 flex items-center justify-between text-xs">
        <span className="text-navy-600 font-semibold">Total Fee Demand:</span>
        <span className="font-black text-navy-950 text-sm font-mono">{formatCurrency(total)}</span>
      </div>
    </div>
  );
}
