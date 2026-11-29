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
  | "admissions.view" | "admissions.create" | "admissions.update" | "admissions.delete"
  | "admissions.submit" | "admissions.review" | "admissions.approve" | "admissions.reject"
  | "admissions.verify_documents" | "admissions.download_documents" | "admissions.view_reports"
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

// ── Admission & Enquiry Types ────────────────────────────────────────────────

export type EnquiryStatus = "NEW" | "CONTACTED" | "CONVERTED" | "CLOSED";

export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "DOCUMENTS_PENDING"
  | "CORRECTION_REQUIRED"
  | "APPROVED"
  | "REJECTED"
  | "ADMISSION_CONFIRMED";

export type DocumentVerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED"
  | "RESUBMISSION_REQUIRED";

export interface Enquiry {
  id: number;
  enquiry_number: string;
  student_name: string;
  date_of_birth: string;
  gender: string;
  interested_class: string;
  academic_session: string;
  previous_school?: string;
  previous_class?: string;
  father_name?: string;
  mother_name?: string;
  guardian_name?: string;
  contact_number: string;
  alternate_contact?: string;
  email?: string;
  address?: string;
  enquiry_source: string;
  follow_up_date?: string;
  assigned_to?: string;
  remarks?: string;
  status: EnquiryStatus;
  created_at: string;
  updated_at: string;
}

export interface AdmissionDocument {
  id: number;
  application_id: number;
  document_type: string;
  original_filename: string;
  content_type: string;
  file_size: number;
  verification_status: DocumentVerificationStatus;
  verified_by?: string;
  verified_at?: string;
  rejection_reason?: string;
  uploaded_at: string;
}

export interface AdmissionApplication {
  id: number;
  application_number: string;
  enquiry_id?: number;
  student_name: string;
  date_of_birth: string;
  gender: string;
  nationality: string;
  blood_group?: string;
  category: string;
  requested_class: string;
  academic_session: string;
  previous_school?: string;
  previous_class?: string;
  father_name?: string;
  father_occupation?: string;
  mother_name?: string;
  mother_occupation?: string;
  guardian_name?: string;
  contact_number: string;
  alternate_contact?: string;
  email?: string;
  address: string;
  emergency_contact?: string;
  medical_info?: string;
  special_requirements?: string;
  status: ApplicationStatus;
  submitted_at?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_remarks?: string;
  approval_reason?: string;
  admission_number?: string;
  created_at: string;
  updated_at: string;
  documents: AdmissionDocument[];
}

export interface AdmissionDashboardSummary {
  total_enquiries: number;
  new_enquiries: number;
  applications_submitted: number;
  under_review: number;
  documents_pending: number;
  approved_applications: number;
  rejected_applications: number;
  confirmed_admissions: number;
  class_distribution: Record<string, number>;
  recent_enquiries: Enquiry[];
  recent_applications: AdmissionApplication[];
}

// ── School Settings & Academic Session Types ────────────────────────────────
export interface AcademicSession {
  id: number;
  school_id: number;
  name: string;
  start_date?: string;
  end_date?: string;
  is_current: boolean;
}

export interface SchoolSettings {
  id: number;
  name: string;
  code?: string;
  logo_text?: string;
  logo_url?: string;
  address?: string;
  phone?: string;
  email?: string;
  affiliation?: string;
  current_session: string;
  available_sessions: AcademicSession[];
}
