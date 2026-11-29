// Dashboard page (Day 2 version)

import { useEffect, useState } from "react";
import { Users, ClipboardList, IndianRupee, AlertCircle } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardHeader } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import { healthApi, type HealthResponse } from "../services/api";

function KpiCard({
  title,
  value,
  sub,
  icon,
  color = "navy",
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  color?: string;
}) {
  const colorMap: Record<string, string> = {
    navy:    "bg-navy-50 text-navy-600 border-navy-200",
    teal:    "bg-teal-50 text-teal-600 border-teal-200",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-200",
    amber:   "bg-amber-50 text-amber-600 border-amber-200",
  };
  return (
    <div className={`bg-white rounded-xl border p-5 shadow-sm flex items-start gap-4 ${colorMap[color]}`}>
      <div className={`p-2 rounded-lg ${colorMap[color]}`}>{icon}</div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{title}</p>
        <p className="text-2xl font-bold text-navy-900 mt-0.5">{value}</p>
        <p className="text-xs text-navy-400 mt-0.5">{sub}</p>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    healthApi.check().then(setHealth).catch(() => null);
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Welcome back, {user?.full_name.split(" ")[0]} 👋
          </h1>
          <p className="text-navy-500 text-sm mt-1">Academic Session 2026–27 · Today is {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={health?.status === "ok" ? "success" : "warning"} dot>
            {health ? `API v${health.version} · DB ${health.database}` : "Checking…"}
          </Badge>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Total Students" value="—" sub="Enrolment data coming" icon={<Users size={18} />} color="navy" />
        <KpiCard title="Today's Attendance" value="—" sub="No records yet" icon={<ClipboardList size={18} />} color="teal" />
        <KpiCard title="Fee Collected" value="—" sub="Finance module Day 3+" icon={<IndianRupee size={18} />} color="emerald" />
        <KpiCard title="Pending Approvals" value="—" sub="Workflow coming soon" icon={<AlertCircle size={18} />} color="amber" />
      </div>

      {/* Auth info card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Your Account" subtitle="Current session details" />
          <dl className="space-y-3 text-sm">
            {[
              ["Username", user?.username],
              ["Full Name", user?.full_name],
              ["Email", user?.email],
              ["Role", user?.role.replace(/_/g, " ")],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between items-center py-2 border-b border-surface-200 last:border-0">
                <dt className="text-navy-500 font-medium">{k}</dt>
                <dd className="text-navy-800 font-semibold">{v ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <CardHeader title="Your Permissions" subtitle={`${user?.permissions.length ?? 0} granted`} />
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
            {user?.permissions.map((p) => (
              <Badge key={p} variant="default">{p}</Badge>
            ))}
          </div>
        </Card>
      </div>

      {/* Day 2 notice */}
      <div className="bg-navy-50 border border-navy-200 rounded-xl p-5">
        <h3 className="font-semibold text-navy-800 text-sm mb-1">🔐 Day 2 — Auth & RBAC Complete</h3>
        <p className="text-xs text-navy-600">
          Login, JWT authentication, role-based navigation, protected routes, and permission enforcement are all live.
          ERP modules (students, fees, attendance, etc.) will be built from Day 3 onwards.
        </p>
      </div>
    </div>
  );
}
