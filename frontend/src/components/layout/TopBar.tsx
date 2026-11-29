// Top navigation bar

import { useState } from "react";
import { Menu, Bell, LogOut, User, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../ui/Toast";

interface TopBarProps {
  pageTitle: string;
  onMenuClick: () => void;
}

export function TopBar({ pageTitle, onMenuClick }: TopBarProps) {
  const { user, logout } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    success("You have been logged out.");
    navigate("/login", { replace: true });
  };

  if (!user) return null;

  const initials = user.full_name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <header className="h-14 bg-white border-b border-surface-300 px-4 md:px-6 flex items-center justify-between shrink-0 relative z-30">
      {/* Left: hamburger + page title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-lg text-navy-600 hover:bg-surface-200 transition-colors"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <p className="text-xs text-navy-400 hidden sm:block">Shaheed Rajpal DAV Public School</p>
          <h1 className="text-sm font-semibold text-navy-900 leading-tight">{pageTitle}</h1>
        </div>
      </div>

      {/* Right: notifications + profile */}
      <div className="flex items-center gap-2">
        {/* Session info */}
        <span className="hidden lg:block text-xs text-navy-400 mr-2">Session 2026–27</span>

        {/* Notification bell */}
        <button
          className="relative p-2 rounded-lg text-navy-500 hover:bg-surface-200 transition-colors"
          aria-label="Notifications"
        >
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-red-500 rounded-full" />
        </button>

        {/* Profile dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen((o) => !o)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-200 transition-colors"
            aria-expanded={profileOpen}
            aria-haspopup="true"
          >
            <div className="w-7 h-7 rounded-full bg-navy-100 flex items-center justify-center text-xs font-bold text-navy-700">
              {initials}
            </div>
            <span className="hidden sm:block text-sm font-medium text-navy-800 max-w-[120px] truncate">
              {user.full_name.split(" ")[0]}
            </span>
            <ChevronDown size={14} className="text-navy-400" />
          </button>

          {profileOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setProfileOpen(false)}
              />
              <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl border border-surface-300 shadow-lg z-20 py-1">
                <div className="px-4 py-3 border-b border-surface-200">
                  <p className="text-sm font-semibold text-navy-900 truncate">{user.full_name}</p>
                  <p className="text-xs text-navy-500 truncate">{user.email}</p>
                  <p className="text-xs text-navy-400 mt-0.5">{user.role.replace("_", " ")}</p>
                </div>
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-navy-700 hover:bg-surface-100 transition-colors"
                  onClick={() => { setProfileOpen(false); navigate("/profile"); }}
                >
                  <User size={14} /> My Profile
                </button>
                <button
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  onClick={handleLogout}
                >
                  <LogOut size={14} /> Log Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
