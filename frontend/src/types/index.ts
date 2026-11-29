// Shared TypeScript types for the frontend

export type UserRole =
  | "SUPER_ADMIN"
  | "PRINCIPAL"
  | "ADMIN"
  | "TEACHER"
  | "ACCOUNTANT"
  | "LIBRARIAN"
  | "TRANSPORT_MANAGER"
  | "PARENT"
  | "STUDENT";

export interface CurrentUser {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  permissions: string[];
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface ApiError {
  detail: string;
}

// All available permissions
export type Permission =
  | "dashboard.view"
  | "students.view" | "students.create" | "students.update" | "students.delete"
  | "admissions.view" | "admissions.create" | "admissions.approve"
  | "attendance.view" | "attendance.mark"
  | "academics.view" | "academics.manage"
  | "exams.view" | "exams.manage"
  | "fees.view" | "fees.collect" | "fees.refund"
  | "staff.view" | "staff.manage"
  | "transport.view" | "transport.manage"
  | "library.view" | "library.manage"
  | "communication.view" | "communication.send"
  | "reports.view" | "reports.export"
  | "settings.view" | "settings.manage"
  | "users.view" | "users.manage";

// ── Dashboard Types ──────────────────────────────────────────────────────────

export interface KPICardData {
  id: string;
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trend_type: "up" | "down" | "neutral";
  icon: "students" | "staff" | "classes" | "attendance" | "fees" | "pending";
  color: "blue" | "emerald" | "purple" | "amber" | "rose";
}

export interface AttendancePoint {
  label: string;
  present_pct: number;
  absent_pct: number;
}

export interface AttendanceTrendResponse {
  period: string;
  points: AttendancePoint[];
  average_present: number;
  is_demo: boolean;
}

export interface FeeCollectionResponse {
  period: string;
  collected_amount: number;
  pending_amount: number;
  total_demand: number;
  collected_pct: number;
  currency: string;
  is_demo: boolean;
}

export interface ActivityItem {
  id: string;
  title: string;
  description?: string;
  actor: string;
  time_ago: string;
  category: "admission" | "fee" | "notice" | "attendance" | "exam";
  type: "primary" | "success" | "warning" | "info";
}

export interface UpcomingEventItem {
  id: string;
  title: string;
  date_formatted: string;
  time_range: string;
  category: string;
  color: "blue" | "purple" | "emerald" | "amber";
}

export interface NotificationItem {
  id: string;
  title: string;
  time_ago: string;
  is_read: boolean;
  type: "info" | "warning" | "success" | "alert";
  link?: string;
}

export interface QuickActionItem {
  id: string;
  title: string;
  icon: string;
  route: string;
  required_permission?: string;
  is_implemented: boolean;
}

export interface DashboardSummaryResponse {
  role: string;
  welcome_name: string;
  session: string;
  current_date: string;
  kpis: KPICardData[];
  upcoming_events: UpcomingEventItem[];
  quick_actions: QuickActionItem[];
  is_demo: boolean;
}

export interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  route: string;
}

export interface GlobalSearchResponse {
  query: string;
  count: number;
  results: SearchResultItem[];
}
