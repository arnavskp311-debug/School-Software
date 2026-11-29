// Responsive Attendance Line Chart (Mon - Sun)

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
  const height = 180;
  const paddingX = 40;
  const paddingY = 25;

  const stepX = (width - paddingX * 2) / (points.length - 1);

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

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between">
      {/* Card Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <Calendar size={18} />
          </div>
          <h3 className="font-bold text-navy-900 text-sm sm:text-base">Attendance Overview</h3>
        </div>

        {/* Period Selector */}
        <div className="relative">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="text-xs font-semibold text-navy-600 bg-surface-50 border border-surface-200 rounded-lg px-2.5 py-1.5 pr-7 appearance-none cursor-pointer focus:outline-none focus:ring-1 focus:ring-navy-300"
          >
            <option>This Month</option>
            <option>This Week</option>
            <option>Previous Term</option>
          </select>
          <ChevronDown size={14} className="absolute right-2 top-2 text-navy-400 pointer-events-none" />
        </div>
      </div>

      {/* SVG Chart */}
      <div className="w-full relative h-48 sm:h-52">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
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
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94A3B8"
                  fontWeight="500"
                >
                  {val}%
                </text>
              </g>
            );
          })}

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

          {/* Present Points & Interactive hover */}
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
              {/* X-axis labels */}
              <text
                x={c.x}
                y={height - 5}
                textAnchor="middle"
                fontSize="11"
                fill="#64748B"
                fontWeight="500"
              >
                {c.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Hover Tooltip */}
        {hoveredIndex !== null && (
          <div
            className="absolute bg-navy-950 text-white text-xs rounded-lg px-2.5 py-1.5 shadow-lg pointer-events-none transform -translate-x-1/2 -translate-y-full"
            style={{
              left: `${(presentCoords[hoveredIndex].x / width) * 100}%`,
              top: `${(presentCoords[hoveredIndex].y / height) * 100}%`,
            }}
          >
            <p className="font-semibold">{points[hoveredIndex].label}</p>
            <p className="text-blue-300">Present: {points[hoveredIndex].present_pct}%</p>
            <p className="text-orange-300">Absent: {points[hoveredIndex].absent_pct}%</p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-3 pt-3 border-t border-surface-100 text-xs font-medium">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
          <span className="text-navy-700">Present</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
          <span className="text-navy-700">Absent</span>
        </div>
      </div>
    </div>
  );
}
