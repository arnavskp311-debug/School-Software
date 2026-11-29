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
