// Recent Activities Timeline Card with explicit Demo labeling

import { UserPlus, CreditCard, Bell, CheckCircle2, ArrowRight } from "lucide-react";
import type { ActivityItem } from "../../types";

interface RecentActivitiesCardProps {
  activities?: ActivityItem[];
}

const DEFAULT_ACTIVITIES: ActivityItem[] = [
  {
    id: "act-demo-1",
    title: "[DEMO] New admission recorded",
    description: "Demo Record · Enrolment confirmed for Demo Pupil Alpha (Class 1-A)",
    actor: "System Demo",
    time_ago: "2 hours ago",
    category: "admission",
    type: "success",
  },
  {
    id: "act-demo-2",
    title: "[DEMO] Fee receipt generated",
    description: "Demo Record · Fee receipt #DEMO-16255 for Roll DEMO-2025-008",
    actor: "System Demo",
    time_ago: "3 hours ago",
    category: "fee",
    type: "primary",
  },
  {
    id: "act-demo-3",
    title: "[DEMO] New notice published",
    description: "Demo Record · 'Sample School Notice' on demo portal",
    actor: "System Demo",
    time_ago: "4 hours ago",
    category: "notice",
    type: "info",
  },
  {
    id: "act-demo-4",
    title: "[DEMO] Attendance marked",
    description: "Demo Record · Class 10-A daily roll (Sample overview)",
    actor: "System Demo",
    time_ago: "5 hours ago",
    category: "attendance",
    type: "warning",
  },
];

export function RecentActivitiesCard({ activities = DEFAULT_ACTIVITIES }: RecentActivitiesCardProps) {
  const getIcon = (category: string) => {
    switch (category) {
      case "admission":
        return (
          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <UserPlus size={15} />
          </div>
        );
      case "fee":
        return (
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <CreditCard size={15} />
          </div>
        );
      case "notice":
        return (
          <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
            <Bell size={15} />
          </div>
        );
      case "attendance":
      default:
        return (
          <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={15} />
          </div>
        );
    }
  };

  const list = activities && activities.length > 0 ? activities : DEFAULT_ACTIVITIES;

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-navy-900 text-sm sm:text-base">Recent Activities</h3>
          <button
            type="button"
            onClick={() => alert("Audit log viewer will be available in Reports module.")}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Timeline List */}
        <div className="space-y-3.5">
          {list.map((item) => {
            const isDemo = item.title.includes("[DEMO]") || item.description?.includes("Demo");
            return (
              <div key={item.id} className="flex items-start gap-3 relative">
                {getIcon(item.category)}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs font-semibold text-navy-900 leading-snug truncate">
                      {item.title}
                    </p>
                    {isDemo && (
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                        Demo
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-[11px] text-navy-500 leading-tight truncate mt-0.5">
                      {item.description}
                    </p>
                  )}
                  <span className="text-[10px] text-navy-400 font-medium block mt-0.5">
                    {item.time_ago}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
