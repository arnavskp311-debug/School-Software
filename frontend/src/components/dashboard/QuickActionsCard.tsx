// Quick Actions Grid Card

import { UserPlus, CalendarCheck, CreditCard, Megaphone, BarChart3, MoreHorizontal, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../ui/Toast";
import type { QuickActionItem } from "../../types";

interface QuickActionsCardProps {
  actions?: QuickActionItem[];
}

export function QuickActionsCard({ actions }: QuickActionsCardProps) {
  const { info } = useToast();
  const navigate = useNavigate();

  const defaultActions = [
    { id: "qa-student", title: "Add Student", icon: "user-plus", route: "/admissions", color: "text-blue-600 bg-blue-50" },
    { id: "qa-attendance", title: "Mark Attendance", icon: "calendar-check", route: "/attendance", color: "text-emerald-600 bg-emerald-50" },
    { id: "qa-fee", title: "Collect Fee", icon: "credit-card", route: "/fees", color: "text-amber-600 bg-amber-50" },
    { id: "qa-notice", title: "Create Notice", icon: "megaphone", route: "/communication", color: "text-purple-600 bg-purple-50" },
    { id: "qa-reports", title: "View Reports", icon: "bar-chart", route: "/reports", color: "text-cyan-600 bg-cyan-50" },
    { id: "qa-more", title: "More Options", icon: "more-horizontal", route: "/settings", color: "text-navy-600 bg-surface-100" },
  ];

  const displayActions = actions && actions.length > 0 ? actions.map((a, i) => ({
    id: a.id,
    title: a.title,
    icon: a.icon,
    route: a.route,
    color: defaultActions[i % defaultActions.length]?.color || "text-blue-600 bg-blue-50",
  })) : defaultActions;

  const handleClick = (item: { title: string; route: string }) => {
    // Check if module is already a placeholder or implemented
    info(`Navigating to ${item.title}...`);
    navigate(item.route);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "user-plus": return <UserPlus size={18} />;
      case "calendar-check": return <CalendarCheck size={18} />;
      case "credit-card": return <CreditCard size={18} />;
      case "megaphone": return <Megaphone size={18} />;
      case "bar-chart": return <BarChart3 size={18} />;
      case "more-horizontal":
      default:
        return <MoreHorizontal size={18} />;
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Zap size={18} className="text-amber-500 fill-amber-500" />
        <h3 className="font-bold text-navy-900 text-sm sm:text-base">Quick Actions</h3>
      </div>

      {/* 2x3 Grid matching mockup */}
      <div className="grid grid-cols-3 gap-2.5">
        {displayActions.map((act) => (
          <button
            key={act.id}
            type="button"
            onClick={() => handleClick(act)}
            className="flex flex-col items-center justify-center p-3 rounded-xl border border-surface-200/80 hover:border-navy-300 hover:shadow-sm bg-white hover:bg-surface-50 transition-all duration-150 text-center group"
          >
            <div className={`p-2.5 rounded-xl ${act.color} group-hover:scale-105 transition-transform shrink-0 mb-1.5`}>
              {getIcon(act.icon)}
            </div>
            <span className="text-[11px] font-semibold text-navy-700 leading-tight">
              {act.title}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
