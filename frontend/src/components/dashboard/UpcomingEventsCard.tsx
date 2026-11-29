// Upcoming Events Card

import { Calendar, ArrowRight } from "lucide-react";
import type { UpcomingEventItem } from "../../types";

interface UpcomingEventsCardProps {
  events?: UpcomingEventItem[];
}

const DEFAULT_EVENTS: UpcomingEventItem[] = [
  {
    id: "evt-1",
    title: "PTM Meeting",
    date_formatted: "May 02 2025",
    time_range: "10:00 AM - 12:00 PM",
    category: "Meeting",
    color: "blue",
  },
  {
    id: "evt-2",
    title: "Annual Examination",
    date_formatted: "May 05 2025",
    time_range: "09:00 AM - 12:00 PM",
    category: "Exam",
    color: "purple",
  },
];

export function UpcomingEventsCard({ events = DEFAULT_EVENTS }: UpcomingEventsCardProps) {
  return (
    <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm flex flex-col justify-between h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
            <Calendar size={18} />
          </div>
          <h3 className="font-bold text-navy-900 text-sm sm:text-base">Upcoming Events</h3>
        </div>
        <button
          type="button"
          onClick={() => alert("School calendar will be available in Academics module.")}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
        >
          <span>View Calendar</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Events List */}
      <div className="space-y-3">
        {events.map((evt) => {
          const [month, day] = evt.date_formatted.split(" ");
          return (
            <div
              key={evt.id}
              className="flex items-center gap-3.5 p-2.5 rounded-xl bg-surface-50 hover:bg-surface-100/80 transition-colors border border-surface-200/60"
            >
              {/* Date Box */}
              <div className="w-14 h-12 rounded-xl bg-white border border-surface-200 shadow-xs flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] font-bold text-navy-400 uppercase leading-none">
                  {month}
                </span>
                <span className="text-base font-extrabold text-navy-900 leading-none mt-0.5">
                  {day}
                </span>
              </div>

              {/* Event Details */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${
                    evt.color === "purple" ? "bg-purple-600" : "bg-blue-600"
                  }`} />
                  <p className="text-xs font-bold text-navy-900 truncate">{evt.title}</p>
                </div>
                <p className="text-[11px] text-navy-500 mt-0.5">{evt.time_range}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
