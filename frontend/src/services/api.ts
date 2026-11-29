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
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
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
