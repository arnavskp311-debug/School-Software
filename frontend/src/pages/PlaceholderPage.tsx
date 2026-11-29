// Placeholder module page

import { Construction } from "lucide-react";
import { useLocation } from "react-router-dom";
import { NAV_ITEMS } from "../config/navigation";

export function PlaceholderPage() {
  const location = useLocation();
  const item = NAV_ITEMS.find((n) => location.pathname.startsWith(n.path));
  const name = item?.label ?? "This module";

  return (
    <div className="flex flex-col items-center justify-center min-h-[55vh] text-center px-4">
      <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mb-4">
        <Construction size={28} className="text-amber-500" />
      </div>
      <h2 className="text-xl font-bold text-navy-900 mb-2">{name}</h2>
      <p className="text-navy-500 text-sm max-w-sm">
        This module is planned and will be built in an upcoming sprint. Navigation
        and permissions are already set up — just the UI is pending.
      </p>
    </div>
  );
}
