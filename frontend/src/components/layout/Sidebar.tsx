// Role-aware Sidebar

import { NavLink, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { NAV_ITEMS } from "../../config/navigation";
import { Badge } from "../ui/Badge";
import type { UserRole } from "../../types";

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const roleLabels: Record<UserRole, { label: string; variant: "default" | "success" | "warning" | "danger" | "info" | "neutral" }> = {
  SUPER_ADMIN:       { label: "Super Admin",       variant: "danger"  },
  PRINCIPAL:         { label: "Principal",          variant: "info"    },
  ADMIN:             { label: "Admin",              variant: "default" },
  TEACHER:           { label: "Teacher",            variant: "success" },
  ACCOUNTANT:        { label: "Accountant",         variant: "warning" },
  LIBRARIAN:         { label: "Librarian",          variant: "neutral" },
  TRANSPORT_MANAGER: { label: "Transport Mgr",      variant: "neutral" },
  PARENT:            { label: "Parent",             variant: "neutral" },
  STUDENT:           { label: "Student",            variant: "neutral" },
};

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const allowedItems = NAV_ITEMS.filter((item) => hasPermission(item.requiredPermission));

  if (!user) return null;
  const roleMeta = roleLabels[user.role];

  return (
    <div className="flex flex-col h-full">
      {/* Logo / school branding */}
      <div className="px-4 py-5 border-b border-surface-300 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-navy-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
            SR
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-navy-900 leading-tight truncate">Smart School ERP</p>
            <p className="text-[10px] text-navy-400 leading-tight">S.R. DAV · DL-004</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="ml-2 p-1 rounded hover:bg-surface-200 text-navy-500 md:hidden"
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Nav items — role-filtered */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {allowedItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname.startsWith(item.path);
          return (
            <NavLink
              key={item.key}
              to={item.path}
              onClick={onClose}
              className={[
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-100",
                isActive
                  ? "bg-navy-100 text-navy-900 font-semibold"
                  : "text-navy-600 hover:bg-navy-50 hover:text-navy-900",
              ].join(" ")}
            >
              <Icon size={16} className="shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User info at bottom */}
      <div className="px-4 py-3 border-t border-surface-300 space-y-1.5">
        <p className="text-xs font-semibold text-navy-800 truncate">{user.full_name}</p>
        <div className="flex items-center gap-2">
          <Badge variant={roleMeta.variant}>{roleMeta.label}</Badge>
        </div>
        <p className="text-[10px] text-navy-400 truncate">{user.email}</p>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 shrink-0 flex-col bg-white border-r border-surface-300 h-full">
        <SidebarContent />
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 bg-white h-full shadow-xl flex flex-col">
            <SidebarContent onClose={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
