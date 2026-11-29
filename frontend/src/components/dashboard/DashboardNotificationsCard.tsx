// Dashboard Notifications Widget (Bottom Row)

import { Bell, ArrowRight } from "lucide-react";
import { useState, useEffect } from "react";
import { dashboardApi } from "../../services/api";
import type { NotificationItem } from "../../types";

export function DashboardNotificationsCard() {
  const [items, setItems] = useState<NotificationItem[]>([
    {
      id: "n1",
      title: 'New admission request from enquiry',
      time_ago: "2 hours ago",
      is_read: false,
      type: "alert",
    },
    {
      id: "n2",
      title: "Fee payment received",
      time_ago: "3 hours ago",
      is_read: false,
      type: "info",
    },
  ]);

  useEffect(() => {
    dashboardApi.getNotifications().then((res) => {
      if (res && res.length > 0) {
        setItems(res.slice(0, 3));
      }
    }).catch(() => {});
  }, []);

  const handleMarkAll = () => {
    dashboardApi.markAllNotificationsRead().catch(() => {});
    setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <Bell size={18} />
          </div>
          <h3 className="font-bold text-navy-900 text-sm sm:text-base">Notifications</h3>
        </div>
        <button
          type="button"
          onClick={handleMarkAll}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
        >
          <span>Mark All Read</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* List */}
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between p-2.5 rounded-xl bg-surface-50 hover:bg-surface-100/80 transition-colors border border-surface-200/60"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  !item.is_read
                    ? item.type === "alert"
                      ? "bg-red-500"
                      : "bg-blue-600"
                    : "bg-surface-300"
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-navy-900 truncate">{item.title}</p>
                <p className="text-[10px] text-navy-400 mt-0.5">{item.time_ago}</p>
              </div>
            </div>
            <ArrowRight size={14} className="text-navy-400 shrink-0 ml-2" />
          </div>
        ))}
      </div>
    </div>
  );
}
