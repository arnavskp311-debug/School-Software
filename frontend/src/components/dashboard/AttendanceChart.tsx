// Responsive Attendance Line Chart (Mon - Sun) with high-contrast labels and metrics

import { useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import type { AttendancePoint } from "../../types";

interface AttendanceChartProps {
  points?: AttendancePoint[];
}

const DEFAULT_POINTS: AttendancePoint[] = [
  { label: "Mon", present_pct: 84.0, absent_pct: 16.0 },
  { label: "Tue", present_pct: 88.5, absent_pct: 11.5 },
  { label: "Wed", present_pct: 83.0, absent_pct: 17.0 },
  { label: "Thu", present_pct: 91.0, absent_pct: 9.0 },
  { label: "Fri", present_pct: 86.0, absent_pct: 14.0 },
  { label: "Sat", present_pct: 92.5, absent_pct: 7.5 },
  { label: "Sun", present_pct: 0.0, absent_pct: 0.0 },
];

export function AttendanceChart({ points = DEFAULT_POINTS }: AttendanceChartProps) {
  const [period, setPeriod] = useState("This Month");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // SVG Chart geometry
  const width = 500;
  const height = 190;
  const paddingX = 42;
  const paddingY = 25;

  const stepX = (width - paddingX * 2) / Math.max(points.length - 1, 1);

  // Calculate coordinates (0% at bottom, 100% at top)
  const getY = (pct: number) => height - paddingY - (pct / 100) * (height - paddingY * 2);

  const presentCoords = points.map((p, i) => ({
    x: paddingX + i * stepX,
    y: p.present_pct > 0 ? getY(p.present_pct) : height - paddingY,
    pct: p.present_pct,
    label: p.label,
  }));

  const absentCoords = points.map((p, i) => ({
    x: paddingX + i * stepX,
    y: p.absent_pct > 0 ? getY(p.absent_pct) : height - paddingY,
    pct: p.absent_pct,
    label: p.label,
  }));

  // Build SVG path strings
  const buildPath = (coords: { x: number; y: number }[]) =>
    coords.reduce((acc, c, i) => (i === 0 ? `M ${c.x},${c.y}` : `${acc} L ${c.x},${c.y}`), "");

  const presentPath = buildPath(presentCoords);
  const absentPath = buildPath(absentCoords);

  // Area under present curve
  const presentAreaPath = `${presentPath} L ${presentCoords[presentCoords.length - 1].x},${height - paddingY} L ${presentCoords[0].x},${height - paddingY} Z`;

  // Compute active weekday averages (excluding Sun 0%)
  const activeDays = points.filter((p) => p.present_pct > 0);
  const avgPresent = activeDays.length
    ? (activeDays.reduce((acc, p) => acc + p.present_pct, 0) / activeDays.length).toFixed(1)
    : "87.5";
  const avgAbsent = activeDays.length
    ? (activeDays.reduce((acc, p) => acc + p.absent_pct, 0) / activeDays.length).toFixed(1)
    : "12.5";

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
      {/* Card Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <Calendar size={18} />
          </div>
          <div>
            <h3 className="font-bold text-navy-900 text-sm sm:text-base leading-tight">Attendance Overview</h3>
            <p className="text-[11px] text-navy-400 mt-0.5">Average Attendance: <span className="font-semibold text-emerald-600">{avgPresent}%</span></p>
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
            <option>This Week</option>
            <option>Previous Term</option>
          </select>
          <ChevronDown size={14} className="absolute right-2 top-2 text-navy-400 pointer-events-none" />
        </div>
      </div>

      {/* SVG Chart */}
      <div className="w-full relative h-48 sm:h-52 my-1">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Y-axis gridlines (0%, 25%, 50%, 75%, 100%) */}
          {[100, 75, 50, 25, 0].map((val) => {
            const y = getY(val);
            return (
              <g key={val}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={val === 0 ? "none" : "3 3"}
                  strokeWidth="1"
                />
                <text
                  x={paddingX - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="11"
                  fill="#475569"
                  fontWeight="600"
                >
                  {val}%
                </text>
              </g>
            );
          })}

          {/* Present Area Fill */}
          <path d={presentAreaPath} fill="url(#presentGrad)" />

          {/* Absent Path (Orange) */}
          <path
            d={absentPath}
            fill="none"
            stroke="#F97316"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Present Path (Blue) */}
          <path
            d={presentPath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Points & Interactive hover */}
          {presentCoords.map((c, i) => (
            <g key={i}>
              {/* Absent dot */}
              <circle
                cx={c.x}
                cy={absentCoords[i].y}
                r="3.5"
                fill="#FFFFFF"
                stroke="#F97316"
                strokeWidth="2"
              />
              {/* Present dot */}
              <circle
                cx={c.x}
                cy={c.y}
                r={hoveredIndex === i ? "6" : "4.5"}
                fill="#FFFFFF"
                stroke="#2563EB"
                strokeWidth="2.5"
                className="cursor-pointer transition-all"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
              {/* X-axis labels (High Contrast) */}
              <text
                x={c.x}
                y={height - 6}
                textAnchor="middle"
                fontSize="12"
                fill="#1E293B"
                fontWeight="600"
              >
                {c.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Hover Tooltip */}
        {hoveredIndex !== null && (
          <div
            className="absolute bg-navy-950 text-white text-xs rounded-xl px-3 py-2 shadow-xl pointer-events-none transform -translate-x-1/2 -translate-y-full border border-navy-800 z-10"
            style={{
              left: `${(presentCoords[hoveredIndex].x / width) * 100}%`,
              top: `${(presentCoords[hoveredIndex].y / height) * 100}%`,
            }}
          >
            <p className="font-bold text-slate-100">{points[hoveredIndex].label}day Attendance</p>
            <div className="flex items-center gap-3 mt-1 text-[11px]">
              <span className="text-blue-300 font-semibold">Present: {points[hoveredIndex].present_pct}%</span>
              <span className="text-orange-300 font-semibold">Absent: {points[hoveredIndex].absent_pct}%</span>
            </div>
          </div>
        )}
      </div>

      {/* High-Readability Legend with Computed Averages */}
      <div className="flex items-center justify-center gap-6 pt-3 border-t border-surface-100 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-blue-600 shrink-0" />
          <span className="text-navy-900 font-semibold">Present ({avgPresent}%)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-orange-500 shrink-0" />
          <span className="text-navy-900 font-semibold">Absent ({avgAbsent}%)</span>
        </div>
      </div>
    </div>
  );
}
