import {
  Users,
  ClipboardList,
  BookOpen,
  IndianRupee,
  UserCheck,
  Bus,
  BookMarked,
  MessageSquare,
  BarChart3,
  Settings,
  LayoutDashboard,
  UserPlus,
  GraduationCap,
} from "lucide-react";

interface NavItem {
  label: string;
  icon: React.ReactNode;
  key: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard",       icon: <LayoutDashboard size={16} />, key: "dashboard" },
  { label: "Admissions",      icon: <UserPlus size={16} />,        key: "admissions" },
  { label: "Students",        icon: <Users size={16} />,           key: "students" },
  { label: "Academics",       icon: <GraduationCap size={16} />,   key: "academics" },
  { label: "Attendance",      icon: <ClipboardList size={16} />,   key: "attendance" },
  { label: "Examinations",    icon: <BookOpen size={16} />,        key: "examinations" },
  { label: "Fees & Accounts", icon: <IndianRupee size={16} />,     key: "fees" },
  { label: "Staff & Payroll", icon: <UserCheck size={16} />,       key: "staff" },
  { label: "Transport",       icon: <Bus size={16} />,             key: "transport" },
  { label: "Library",         icon: <BookMarked size={16} />,      key: "library" },
  { label: "Communication",   icon: <MessageSquare size={16} />,   key: "communication" },
  { label: "Reports",         icon: <BarChart3 size={16} />,       key: "reports" },
  { label: "Settings",        icon: <Settings size={16} />,        key: "settings" },
];

interface SidebarProps {
  active: string;
  onSelect: (key: string) => void;
}

export function Sidebar({ active, onSelect }: SidebarProps) {
  return (
    <aside className="w-56 shrink-0 bg-white border-r border-surface-300 flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-5 border-b border-surface-300">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-navy-600 flex items-center justify-center text-white font-bold text-sm">
            SR
          </div>
          <div>
            <p className="text-xs font-bold text-navy-900 leading-tight">Smart School</p>
            <p className="text-[10px] text-navy-400 leading-tight">ERP v1.0</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-0.5">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() => onSelect(item.key)}
            className={`sidebar-link w-full text-left ${active === item.key ? "active" : ""}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-surface-300">
        <p className="text-[10px] text-navy-400 leading-relaxed">
          Shaheed Rajpal DAV<br />Public School · DL-004
        </p>
      </div>
    </aside>
  );
}
