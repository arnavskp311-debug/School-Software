// Professional Login Page

import { type FormEvent, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Lock, User } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useToast } from "../components/ui/Toast";

interface FormErrors {
  username?: string;
  password?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { success } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

  // Already logged in → redirect
  if (isAuthenticated) {
    const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? "/dashboard";
    navigate(from, { replace: true });
  }

  function validate(): boolean {
    const errors: FormErrors = {};
    if (!username.trim()) errors.username = "Username or email is required.";
    if (!password) errors.password = "Password is required.";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoginError(null);

    if (!validate()) return;

    setLoading(true);
    try {
      await login(username.trim(), password);
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? "/dashboard";
      success("Welcome back!");
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Login failed. Please try again.";
      if (msg.toLowerCase().includes("deactivated")) {
        setLoginError("Your account has been deactivated. Please contact the administrator.");
      } else if (msg.toLowerCase().includes("incorrect") || msg.includes("401")) {
        setLoginError("Incorrect username or password. Please check and try again.");
      } else if (msg.includes("fetch") || msg.includes("network") || msg.includes("Failed")) {
        setLoginError("Cannot connect to the server. Please check your connection.");
      } else {
        setLoginError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* School branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm mb-4">
            <span className="text-2xl font-black text-white">SR</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Smart School ERP</h1>
          <p className="text-navy-300 text-sm mt-1">Shaheed Rajpal DAV Public School</p>
        </div>

        {/* Login card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-navy-900">Sign In</h2>
            <p className="text-sm text-navy-500 mt-1">Enter your credentials to access the ERP system.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Error banner */}
            {loginError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700"
              >
                <span className="mt-0.5">⚠</span>
                <span>{loginError}</span>
              </div>
            )}

            <Input
              label="Username or Email"
              id="username"
              type="text"
              autoComplete="username"
              placeholder="e.g. admin or admin@srdav.local"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setFieldErrors((f) => ({ ...f, username: undefined })); }}
              error={fieldErrors.username}
              leftIcon={<User size={16} />}
              disabled={loading}
              required
              autoFocus
            />

            <Input
              label="Password"
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setFieldErrors((f) => ({ ...f, password: undefined })); }}
              error={fieldErrors.password}
              leftIcon={<Lock size={16} />}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-navy-400 hover:text-navy-600 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
              disabled={loading}
              required
            />

            {/* Remember me + Forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-surface-300 text-navy-600 focus:ring-navy-400"
                />
                <span className="text-sm text-navy-600">Remember me</span>
              </label>
              <button
                type="button"
                className="text-sm text-navy-500 hover:text-navy-700 transition-colors"
                onClick={() => alert("Contact your system administrator to reset your password.")}
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading}
              className="w-full mt-2"
            >
              {loading ? "Signing in…" : "Sign In"}
            </Button>
          </form>

          {/* Dev accounts quick filler */}
          {import.meta.env.DEV && (
            <div className="mt-6 pt-5 border-t border-surface-200">
              <p className="text-xs font-bold text-navy-600 uppercase tracking-wide mb-2 flex items-center justify-between">
                <span>Dev Accounts (Local Development)</span>
                <span className="text-[10px] text-blue-600 font-normal">Click to fill</span>
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  ["superadmin", "Admin@12345", "Super Admin"],
                  ["principal", "Principal@12345", "Principal"],
                  ["teacher", "Teacher@12345", "Teacher"],
                  ["accountant", "Account@12345", "Accountant"],
                ].map(([u, p, label]) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      setUsername(u);
                      setPassword(p);
                      setLoginError(null);
                      setFieldErrors({});
                    }}
                    className="text-left p-2 rounded-xl bg-surface-50 hover:bg-blue-50/80 border border-surface-200/90 hover:border-blue-300 transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy-900 group-hover:text-blue-700 text-xs">{u}</span>
                      <span className="text-[10px] text-navy-400 group-hover:text-blue-500 font-medium">{label}</span>
                    </div>
                    <p className="text-[10px] text-navy-500 font-mono mt-0.5 truncate">{p}</p>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-navy-400 mt-2.5 text-center">
                Default password for all accounts: <code>Role@12345</code> (Capitalized role name)
              </p>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-navy-400 mt-6">
          © {new Date().getFullYear()} Smart School ERP · Shaheed Rajpal DAV
        </p>
      </div>
    </div>
  );
}
