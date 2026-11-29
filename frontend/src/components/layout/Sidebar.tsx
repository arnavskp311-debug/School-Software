// Premium Dark Navy Sidebar matching commercial ERP design

import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  GraduationCap,
  ClipboardList,
  BookOpen,
  IndianRupee,
  UserCheck,
  Bus,
  BookMarked,
  MessageSquare,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  Calendar,
  X,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useSchool } from "../../contexts/SchoolContext";
import type { Permission } from "../../types";

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

interface NavMenuItem {
  key: string;
  label: string;
  icon: React.ElementType;
  path: string;
  requiredPermission: Permission;
  children?: { label: string; path: string }[];
}

const SIDEBAR_ITEMS: NavMenuItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/",
    requiredPermission: "dashboard.view",
  },
  {
    key: "admissions",
    label: "Admissions",
    icon: UserPlus,
    path: "/admissions",
    requiredPermission: "admissions.view",
    children: [
      { label: "New Admission Desk", path: "/admissions" },
      { label: "Admission Enquiries", path: "/admissions/enquiries" },
    ],
  },
  {
    key: "students",
    label: "Students",
    icon: Users,
    path: "/students",
    requiredPermission: "students.view",
    children: [
      { label: "Student Directory", path: "/students" },
      { label: "Roll Allocations", path: "/students/rolls" },
    ],
  },
  {
    key: "academics",
    label: "Academics",
    icon: GraduationCap,
    path: "/academics",
    requiredPermission: "academics.view",
    children: [
      { label: "Classes & Sections", path: "/academics" },
      { label: "Subject Mapping", path: "/academics/subjects" },
    ],
  },
  {
    key: "attendance",
    label: "Attendance",
    icon: ClipboardList,
    path: "/attendance",
    requiredPermission: "attendance.view",
    children: [
      { label: "Daily Register", path: "/attendance" },
      { label: "Monthly Summary", path: "/attendance/monthly" },
    ],
  },
  {
    key: "examinations",
    label: "Examinations",
    icon: BookOpen,
    path: "/exams",
    requiredPermission: "exams.view",
  },
  {
    key: "fees",
    label: "Fees & Accounts",
    icon: IndianRupee,
    path: "/fees",
    requiredPermission: "fees.view",
    children: [
      { label: "Fees Counter", path: "/fees" },
      { label: "Fee Heads & Vouchers", path: "/fees/heads" },
      { label: "Defaulter Registry", path: "/fees/defaulters" },
    ],
  },
  {
    key: "staff",
    label: "Staff & HR",
    icon: UserCheck,
    path: "/payroll",
    requiredPermission: "staff.view",
  },
  {
    key: "transport",
    label: "Transport",
    icon: Bus,
    path: "/transport",
    requiredPermission: "transport.view",
  },
  {
    key: "library",
    label: "Library",
    icon: BookMarked,
    path: "/library",
    requiredPermission: "library.view",
  },
  {
    key: "communication",
    label: "Communication",
    icon: MessageSquare,
    path: "/communication",
    requiredPermission: "communication.view",
    children: [
      { label: "Notice Board", path: "/communication" },
      { label: "SMS Broadcasts", path: "/communication/sms" },
    ],
  },
  {
    key: "reports",
    label: "Reports",
    icon: BarChart3,
    path: "/reports",
    requiredPermission: "reports.view",
  },
  {
    key: "settings",
    label: "Settings",
    icon: Settings,
    path: "/settings",
    requiredPermission: "settings.view",
    children: [
      { label: "School Profile", path: "/settings" },
      { label: "User Roles & Permissions", path: "/users" },
    ],
  },
];

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { hasPermission } = useAuth();
  const { school } = useSchool();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const allowedItems = SIDEBAR_ITEMS.filter((item) =>
    hasPermission(item.requiredPermission)
  );

  return (
    <div className="flex flex-col h-full bg-[#0B1528] text-slate-300">
      {/* Brand Header with Golden Crest & Configurable School Info */}
      <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
        <NavLink to="/" onClick={onClose} className="flex items-center gap-3 min-w-0 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-navy-950 font-black text-sm shadow-md shadow-amber-500/20 shrink-0">
            {school.logo_text || "SR"}
          </div>
          <div className="min-w-0">
            <h2 className="text-xs font-black tracking-wide text-white uppercase leading-snug truncate" title={school.name}>
              {school.name || "SMART SCHOOL ERP"}
            </h2>
            <p className="text-[10px] font-bold tracking-widest text-blue-400 uppercase mt-0.5 truncate">
              {school.code ? `${school.code} · ERP` : "ERP SYSTEM"}
            </p>
          </div>
        </NavLink>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 md:hidden shrink-0 ml-1"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 scrollbar-thin scrollbar-thumb-white/10">
        {allowedItems.map((item) => {
          const Icon = item.icon;
          const isExactActive =
            item.path === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(item.path);
          const hasChildren = item.children && item.children.length > 0;
          const isGroupOpen = openGroups[item.key] ?? false;

          return (
            <div key={item.key} className="space-y-0.5">
              <div className="flex items-center">
                <NavLink
                  to={item.path}
                  onClick={() => {
                    if (onClose) onClose();
                  }}
                  className={`flex-1 flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                    isExactActive
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={16} className={`shrink-0 ${isExactActive ? "text-white" : "text-slate-400"}`} />
                  <span className="truncate">{item.label}</span>
                </NavLink>

                {hasChildren && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      toggleGroup(item.key);
                    }}
                    className="p-2 text-slate-400 hover:text-white transition-colors"
                  >
                    {isGroupOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                )}
              </div>

              {/* Sub-menu if open */}
              {hasChildren && isGroupOpen && (
                <div className="pl-9 pr-2 py-1 space-y-1">
                  {item.children!.map((child) => (
                    <NavLink
                      key={child.path}
                      to={child.path}
                      onClick={onClose}
                      className="block px-2.5 py-1.5 rounded-lg text-[11px] text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                    >
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Academic Session Container (Dynamically bound & navigable) */}
      <div className="p-3 border-t border-white/10 shrink-0">
        <NavLink
          to="/settings"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition-colors group"
          title="Click to configure Academic Sessions in School Settings"
        >
          <Calendar size={16} className="text-blue-400 group-hover:text-blue-300 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] text-slate-400 uppercase font-semibold leading-none">Academic Session</p>
            <p className="text-xs font-bold text-white leading-none mt-1 truncate">
              {school.current_session || "2025-26"}
            </p>
          </div>
          <span className="text-[10px] text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity font-bold">
            Edit
          </span>
        </NavLink>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col bg-[#0B1528] h-full shadow-lg z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-navy-950/60 backdrop-blur-xs"
            onClick={onClose}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#0B1528] h-full shadow-2xl z-50 flex flex-col">
            <SidebarContent onClose={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
