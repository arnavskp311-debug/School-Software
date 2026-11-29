// Role-based nav configuration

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
} from "lucide-react";
import type { Permission } from "../types";

export interface NavItem {
  key: string;
  label: string;
  icon: React.ElementType;
  requiredPermission: Permission;
  path: string;
}

export const NAV_ITEMS: NavItem[] = [
  { key: "dashboard",    label: "Dashboard",       icon: LayoutDashboard, requiredPermission: "dashboard.view",    path: "/dashboard" },
  { key: "admissions",   label: "Admissions",      icon: UserPlus,        requiredPermission: "admissions.view",   path: "/admissions" },
  { key: "students",     label: "Students",        icon: Users,           requiredPermission: "students.view",     path: "/students" },
  { key: "academics",    label: "Academics",       icon: GraduationCap,   requiredPermission: "academics.view",    path: "/academics" },
  { key: "attendance",   label: "Attendance",      icon: ClipboardList,   requiredPermission: "attendance.view",   path: "/attendance" },
  { key: "examinations", label: "Examinations",    icon: BookOpen,        requiredPermission: "exams.view",        path: "/examinations" },
  { key: "fees",         label: "Fees & Accounts", icon: IndianRupee,     requiredPermission: "fees.view",         path: "/fees" },
  { key: "staff",        label: "Staff & HR",      icon: UserCheck,       requiredPermission: "staff.view",        path: "/staff" },
  { key: "transport",    label: "Transport",       icon: Bus,             requiredPermission: "transport.view",    path: "/transport" },
  { key: "library",      label: "Library",         icon: BookMarked,      requiredPermission: "library.view",      path: "/library" },
  { key: "communication",label: "Communication",   icon: MessageSquare,   requiredPermission: "communication.view",path: "/communication" },
  { key: "reports",      label: "Reports",         icon: BarChart3,       requiredPermission: "reports.view",      path: "/reports" },
  { key: "settings",     label: "Settings",        icon: Settings,        requiredPermission: "settings.view",     path: "/settings" },
];
