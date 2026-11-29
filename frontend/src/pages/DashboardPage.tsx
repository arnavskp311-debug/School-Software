// Professional School ERP Dashboard — Day 3

import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Calendar, Sparkles, AlertCircle, RefreshCw } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useSchool } from "../contexts/SchoolContext";
import { dashboardApi } from "../services/api";
import type {
  DashboardSummaryResponse,
  AttendanceTrendResponse,
  FeeCollectionResponse,
  ActivityItem,
} from "../types";

import { KPICard } from "../components/dashboard/KPICard";
import { AttendanceChart } from "../components/dashboard/AttendanceChart";
import { FeeDonutChart } from "../components/dashboard/FeeDonutChart";
import { RecentActivitiesCard } from "../components/dashboard/RecentActivitiesCard";
import { QuickActionsCard } from "../components/dashboard/QuickActionsCard";
import { UpcomingEventsCard } from "../components/dashboard/UpcomingEventsCard";
import { DashboardNotificationsCard } from "../components/dashboard/DashboardNotificationsCard";
import { Spinner } from "../components/ui/Spinner";

export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const { school } = useSchool();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceTrendResponse | null>(null);
  const [fees, setFees] = useState<FeeCollectionResponse | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canViewFees = hasPermission("fees.view");
  const canViewAttendance = hasPermission("attendance.view");
  const canManageSettings = hasPermission("settings.view");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const summaryRes = await dashboardApi.getSummary();
      setSummary(summaryRes);

      if (canViewAttendance) {
        dashboardApi.getAttendance("month").then(setAttendance).catch(() => {});
      }

      if (canViewFees) {
        dashboardApi.getFees("month").then(setFees).catch(() => {});
      }

      dashboardApi.getActivities(6).then(setActivities).catch(() => {});
    } catch (err: any) {
      console.error("Dashboard data load failed:", err);
      setError(err?.detail || "Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  if (loading && !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Spinner size="lg" />
        <p className="text-sm font-medium text-navy-500">Loading school dashboard...</p>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-rose-200 shadow-sm max-w-md mx-auto my-12">
        <AlertCircle size={36} className="text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-navy-900">Dashboard Unavailable</h3>
        <p className="text-xs text-navy-500 mt-1 mb-4">{error}</p>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 text-white text-xs font-semibold rounded-xl hover:bg-navy-800 transition-colors"
        >
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  const welcomeName = summary?.welcome_name || user?.full_name?.split(" ")[0] || "User";
  const currentDate = summary?.current_date || new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const sessionStr = school.current_session || summary?.session || "2025-26";

  return (
    <div className="space-y-6 pb-8">
      {/* ── Welcome Header Row ────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight flex items-center gap-2">
            <span>Welcome back, {welcomeName}!</span>
            <span className="text-2xl">👋</span>
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 font-medium mt-1">
            {school.name ? `${school.name} · ` : ""}Here's what's happening at your school today.
          </p>
        </div>

        {/* Right Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Date pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-surface-200/90 shadow-2xs text-xs font-semibold text-navy-700">
            <Calendar size={14} className="text-blue-600" />
            <span>{currentDate}</span>
          </div>

          {/* Academic Session pill (Navigable to School Settings) */}
          {canManageSettings ? (
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-700 shadow-2xs transition-colors"
              title="Click to configure Academic Sessions in School Settings"
            >
              <span>Session: {sessionStr}</span>
              <span className="text-[10px] text-blue-500 underline font-normal">Edit</span>
            </Link>
          ) : (
            <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100 text-xs font-bold text-blue-700 shadow-2xs">
              Session: {sessionStr}
            </div>
          )}
        </div>
      </div>

      {/* ── Demo Data Notice ───────────────────────────────────────────────────── */}
      {summary?.is_demo && (
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50/80 border border-amber-200/60 text-amber-800 text-xs">
          <Sparkles size={14} className="text-amber-600 shrink-0" />
          <span className="font-medium">
            <strong>Demo Data Active:</strong> Statistics and metrics reflect realistic school parameters for preview. Real database figures will automatically connect as respective ERP modules are completed in Days 4–12.
          </span>
        </div>
      )}

      {/* ── 4 KPI Statistics Cards ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summary?.kpis.map((kpi) => (
          <KPICard key={kpi.id} data={kpi} />
        ))}
      </div>

      {/* ── Middle Row: Charts & Recent Activities ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Card 1: Attendance Overview */}
        <div className="lg:col-span-1 flex flex-col h-full">
          <AttendanceChart points={attendance?.points} />
        </div>

        {/* Card 2: Fee Collection Overview (or Teacher Academic Summary) */}
        <div className="lg:col-span-1 flex flex-col h-full">
          {canViewFees ? (
            <FeeDonutChart
              collected={fees?.collected_amount}
              pending={fees?.pending_amount}
              total={fees?.total_demand}
              percentage={fees?.collected_pct}
            />
          ) : (
            <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
              <div className="flex items-center gap-2 mb-3">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                  <Calendar size={18} />
                </div>
                <h3 className="font-bold text-navy-900 text-sm sm:text-base">My Class Syllabus Progress</h3>
              </div>
              <div className="space-y-3.5 my-2">
                {[
                  { name: "Class 10-A (Mathematics)", progress: 75, status: "On Track" },
                  { name: "Class 10-B (Mathematics)", progress: 68, status: "Needs Review" },
                  { name: "Class 9-A (Science)", progress: 82, status: "Ahead" },
                ].map((item) => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-navy-800">
                      <span>{item.name}</span>
                      <span className="text-blue-600">{item.progress}%</span>
                    </div>
                    <div className="w-full bg-surface-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-navy-400 mt-2">Class assignments and marksheet entry start in Days 4–6.</p>
            </div>
          )}
        </div>

        {/* Card 3: Recent Activities */}
        <div className="lg:col-span-1 flex flex-col h-full">
          <RecentActivitiesCard activities={activities} />
        </div>
      </div>

      {/* ── Bottom Row: Quick Actions, Upcoming Events, Notifications ─────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {/* Card 1: Quick Actions */}
        <div className="lg:col-span-1 flex flex-col h-full">
          <QuickActionsCard actions={summary?.quick_actions} />
        </div>

        {/* Card 2: Upcoming Events */}
        <div className="lg:col-span-1 flex flex-col h-full">
          <UpcomingEventsCard events={summary?.upcoming_events} />
        </div>

        {/* Card 3: Notifications */}
        <div className="lg:col-span-1 flex flex-col h-full">
          <DashboardNotificationsCard />
        </div>
      </div>
    </div>
  );
}
