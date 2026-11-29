// Typed HTTP client for the Smart School ERP backend

import type {
  CurrentUser,
  TokenResponse,
  DashboardSummaryResponse,
  AttendanceTrendResponse,
  FeeCollectionResponse,
  ActivityItem,
  NotificationItem,
  GlobalSearchResponse,
  Enquiry,
  AdmissionApplication,
  AdmissionDocument,
  AdmissionDashboardSummary,
  SchoolSettings,
  AcademicSession,
} from "../types";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

// ── Token management ──────────────────────────────────────────────────────────

const TOKEN_KEY = "school_erp_token";

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

// ── Error handling ───────────────────────────────────────────────────────────

export interface CustomApiError extends Error {
  status: number;
  detail: string;
}

export function makeApiError(status: number, detail: string): CustomApiError {
  const err = new Error(detail) as CustomApiError;
  err.name = "ApiError";
  err.status = status;
  err.detail = detail;
  return err;
}

// ── Fetch wrapper ─────────────────────────────────────────────────────────────

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string>),
  };

  if (requireAuth) {
    const token = tokenStorage.get();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed: ${res.status} ${res.statusText}`;
    try {
      const data = await res.json();
      if (data?.detail) detail = data.detail;
    } catch {
      // ignore non-JSON error bodies
    }
    throw makeApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

// ── Auth API ──────────────────────────────────────────────────────────────────

export const authApi = {
  login: (username: string, password: string): Promise<TokenResponse> =>
    request<TokenResponse>(
      "/api/auth/login/json",
      { method: "POST", body: JSON.stringify({ username, password }) },
      false
    ),

  me: (): Promise<CurrentUser> => request<CurrentUser>("/api/auth/me"),

  logout: (): Promise<void> => request<void>("/api/auth/logout", { method: "POST" }),
};

// ── Dashboard API ─────────────────────────────────────────────────────────────

export const dashboardApi = {
  getSummary: (): Promise<DashboardSummaryResponse> =>
    request<DashboardSummaryResponse>("/api/dashboard/summary"),

  getAttendance: (period: string = "month"): Promise<AttendanceTrendResponse> =>
    request<AttendanceTrendResponse>(`/api/dashboard/attendance?period=${period}`),

  getFees: (period: string = "month"): Promise<FeeCollectionResponse> =>
    request<FeeCollectionResponse>(`/api/dashboard/fees?period=${period}`),

  getActivities: (limit: number = 10): Promise<ActivityItem[]> =>
    request<ActivityItem[]>(`/api/dashboard/activities?limit=${limit}`),

  getNotifications: (): Promise<NotificationItem[]> =>
    request<NotificationItem[]>("/api/dashboard/notifications"),

  markNotificationRead: (id: string): Promise<void> =>
    request<void>(`/api/dashboard/notifications/${id}/read`, { method: "POST" }),

  markAllNotificationsRead: (): Promise<void> =>
    request<void>("/api/dashboard/notifications/mark-all-read", { method: "POST" }),

  search: (q: string): Promise<GlobalSearchResponse> =>
    request<GlobalSearchResponse>(`/api/dashboard/search?q=${encodeURIComponent(q)}`),
};

// ── Admission & Enquiry API ───────────────────────────────────────────────────

export const admissionApi = {
  getSummary: (): Promise<AdmissionDashboardSummary> =>
    request<AdmissionDashboardSummary>("/api/admissions/dashboard/summary"),

  getEnquiries: (params: { skip?: number; limit?: number; status?: string; interested_class?: string; search?: string } = {}): Promise<Enquiry[]> => {
    const q = new URLSearchParams();
    if (params.skip !== undefined) q.append("skip", String(params.skip));
    if (params.limit !== undefined) q.append("limit", String(params.limit));
    if (params.status) q.append("status", params.status);
    if (params.interested_class) q.append("interested_class", params.interested_class);
    if (params.search) q.append("search", params.search);
    return request<Enquiry[]>(`/api/admissions/enquiries?${q.toString()}`);
  },

  createEnquiry: (data: Partial<Enquiry>): Promise<Enquiry> =>
    request<Enquiry>("/api/admissions/enquiries", { method: "POST", body: JSON.stringify(data) }),

  getEnquiry: (id: number): Promise<Enquiry> =>
    request<Enquiry>(`/api/admissions/enquiries/${id}`),

  updateEnquiry: (id: number, data: Partial<Enquiry>): Promise<Enquiry> =>
    request<Enquiry>(`/api/admissions/enquiries/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  convertEnquiry: (id: number): Promise<AdmissionApplication> =>
    request<AdmissionApplication>(`/api/admissions/enquiries/${id}/convert`, { method: "POST" }),

  getApplications: (params: { skip?: number; limit?: number; status?: string; requested_class?: string; search?: string } = {}): Promise<AdmissionApplication[]> => {
    const q = new URLSearchParams();
    if (params.skip !== undefined) q.append("skip", String(params.skip));
    if (params.limit !== undefined) q.append("limit", String(params.limit));
    if (params.status) q.append("status", params.status);
    if (params.requested_class) q.append("requested_class", params.requested_class);
    if (params.search) q.append("search", params.search);
    return request<AdmissionApplication[]>(`/api/admissions/applications?${q.toString()}`);
  },

  createApplication: (data: Partial<AdmissionApplication>): Promise<AdmissionApplication> =>
    request<AdmissionApplication>("/api/admissions/applications", { method: "POST", body: JSON.stringify(data) }),

  getApplication: (id: number): Promise<AdmissionApplication> =>
    request<AdmissionApplication>(`/api/admissions/applications/${id}`),

  updateApplication: (id: number, data: Partial<AdmissionApplication>): Promise<AdmissionApplication> =>
    request<AdmissionApplication>(`/api/admissions/applications/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  submitApplication: (id: number): Promise<AdmissionApplication> =>
    request<AdmissionApplication>(`/api/admissions/applications/${id}/submit`, { method: "POST" }),

  uploadDocument: (appId: number, documentType: string, file: File): Promise<AdmissionDocument> => {
    const formData = new FormData();
    formData.append("document_type", documentType);
    formData.append("file", file);
    return request<AdmissionDocument>(`/api/admissions/applications/${appId}/documents`, {
      method: "POST",
      body: formData,
    });
  },

  verifyDocument: (docId: number, remarks?: string): Promise<AdmissionDocument> =>
    request<AdmissionDocument>(`/api/admissions/documents/${docId}/verify`, {
      method: "POST",
      body: JSON.stringify({ remarks }),
    }),

  rejectDocument: (docId: number, reason: string): Promise<AdmissionDocument> =>
    request<AdmissionDocument>(`/api/admissions/documents/${docId}/reject`, {
      method: "POST",
      body: JSON.stringify({ rejection_reason: reason }),
    }),

  approveApplication: (appId: number, approvalReason: string = "All criteria and documents verified."): Promise<{ status: string; admission_number: string; student_id: number }> =>
    request<{ status: string; admission_number: string; student_id: number }>(`/api/admissions/applications/${appId}/approve`, {
      method: "POST",
      body: JSON.stringify({ approval_reason: approvalReason }),
    }),

  rejectApplication: (appId: number, reason: string): Promise<AdmissionApplication> =>
    request<AdmissionApplication>(`/api/admissions/applications/${appId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  requestCorrection: (appId: number, reason: string): Promise<AdmissionApplication> =>
    request<AdmissionApplication>(`/api/admissions/applications/${appId}/request-correction`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};

// ── School Settings & Sessions ───────────────────────────────────────────────

export const settingsApi = {
  getSchool: (): Promise<SchoolSettings> => request<SchoolSettings>("/api/settings/school"),
  updateSchool: (data: Partial<SchoolSettings>): Promise<SchoolSettings> =>
    request<SchoolSettings>("/api/settings/school", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  listSessions: (): Promise<AcademicSession[]> => request<AcademicSession[]>("/api/settings/sessions"),
  createSession: (data: { name: string; start_date?: string; end_date?: string; is_current?: boolean }): Promise<AcademicSession> =>
    request<AcademicSession>("/api/settings/sessions", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  setActiveSession: (sessionId: number): Promise<SchoolSettings> =>
    request<SchoolSettings>(`/api/settings/sessions/${sessionId}/set-current`, {
      method: "PUT",
    }),
};

// ── Health ────────────────────────────────────────────────────────────────────

export type HealthResponse = {
  status: "ok" | "degraded";
  service: string;
  version: string;
  database: "connected" | "unreachable";
};

export const healthApi = {
  check: (): Promise<HealthResponse> => request<HealthResponse>("/health", {}, false),
};
