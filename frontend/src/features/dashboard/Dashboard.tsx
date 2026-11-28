import { StatusBadge } from "../../components/StatusBadge";
import { KpiCard } from "../../components/KpiCard";
import { Users, ClipboardList, IndianRupee, AlertCircle } from "lucide-react";

export function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="text-sm text-navy-500 mt-1">Academic Session 2026–27</p>
        </div>
        <StatusBadge />
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Students"
          value="—"
          sub="Enrolment data not yet seeded"
          color="navy"
          icon={<Users size={18} />}
        />
        <KpiCard
          title="Today's Attendance"
          value="—"
          sub="No records for today"
          color="teal"
          icon={<ClipboardList size={18} />}
        />
        <KpiCard
          title="Fee Collected (Nov)"
          value="—"
          sub="Finance module coming soon"
          color="emerald"
          icon={<IndianRupee size={18} />}
        />
        <KpiCard
          title="Pending Approvals"
          value="—"
          sub="Workflow module coming soon"
          color="amber"
          icon={<AlertCircle size={18} />}
        />
      </div>

      {/* Day 1 notice */}
      <div className="card border-l-4 border-navy-500 bg-navy-50">
        <h3 className="text-navy-800">🏗️ Day 1 — Scaffold Complete</h3>
        <p className="text-sm text-navy-600 mt-1">
          The project structure, FastAPI backend, SQLite database, and this React frontend are
          all set up and running. ERP modules will be built day-by-day starting from Day 2.
        </p>
        <ul className="mt-3 text-sm text-navy-700 space-y-1 list-disc list-inside">
          <li>Backend API: <code className="bg-navy-100 px-1 rounded">http://127.0.0.1:8000</code></li>
          <li>Swagger docs: <code className="bg-navy-100 px-1 rounded">http://127.0.0.1:8000/docs</code></li>
          <li>Health check: <code className="bg-navy-100 px-1 rounded">GET /health</code></li>
          <li>Database: SQLite <code className="bg-navy-100 px-1 rounded">backend/school_erp.db</code></li>
        </ul>
      </div>
    </div>
  );
}
