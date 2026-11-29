// Auth context — single source of truth for auth state

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { authApi, tokenStorage } from "../services/api";
import type { CurrentUser, Permission } from "../types";

interface AuthState {
  user: CurrentUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permission: Permission) => boolean;
  clearError: () => void;
}

const AuthContext = createContext<(AuthState & AuthActions) | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  const initialized = useRef(false);

  // On mount: restore session from token
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const token = tokenStorage.get();
    if (!token) {
      setState((s) => ({ ...s, isLoading: false }));
      return;
    }

    authApi
      .me()
      .then((user) =>
        setState({ user, isAuthenticated: true, isLoading: false, error: null })
      )
      .catch(() => {
        // Token is expired or invalid — clear it
        tokenStorage.clear();
        setState({ user: null, isAuthenticated: false, isLoading: false, error: null });
      });
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const { access_token } = await authApi.login(username, password);
      tokenStorage.set(access_token);
      const user = await authApi.me();
      setState({ user, isAuthenticated: true, isLoading: false, error: null });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Login failed. Please try again.";
      tokenStorage.clear();
      setState({ user: null, isAuthenticated: false, isLoading: false, error: msg });
      throw err; // allow caller to handle
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Best-effort
    }
    tokenStorage.clear();
    setState({ user: null, isAuthenticated: false, isLoading: false, error: null });
  }, []);

  const hasPermission = useCallback(
    (permission: Permission): boolean => {
      return state.user?.permissions.includes(permission) ?? false;
    },
    [state.user]
  );

  const clearError = useCallback(() => {
    setState((s) => ({ ...s, error: null }));
  }, []);

  const value = useMemo(
    () => ({ ...state, login, logout, hasPermission, clearError }),
    [state, login, logout, hasPermission, clearError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
