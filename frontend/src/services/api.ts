// API service layer — typed, centralized

import type { CurrentUser, TokenResponse } from "../types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

// ── Token storage ─────────────────────────────────────────────────────────────

const TOKEN_KEY = "erp_access_token";

export const tokenStorage = {
  get: (): string | null => localStorage.getItem(TOKEN_KEY),
  set: (token: string): void => localStorage.setItem(TOKEN_KEY, token),
  clear: (): void => localStorage.removeItem(TOKEN_KEY),
};

// ── API Error type ────────────────────────────────────────────────────────────

export type ApiError = {
  status: number;
  message: string;
};

function makeApiError(status: number, detail: string): Error & ApiError {
  const err = new Error(detail) as Error & ApiError;
  err.status = status;
  return err;
}

// ── Core fetch wrapper ────────────────────────────────────────────────────────

async function request<T>(
  path: string,
  options: RequestInit = {},
  withAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (withAuth) {
    const token = tokenStorage.get();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      detail = body.detail ?? detail;
    } catch {
      // non-JSON error body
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
