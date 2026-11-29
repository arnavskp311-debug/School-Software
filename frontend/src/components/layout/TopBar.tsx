// Top navigation bar with Global Search, Notifications, Profile, and Mobile Toggle

import { useState } from "react";
import { Menu, Search, LogOut, ChevronDown, User as UserIcon, School } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../ui/Toast";
import { NotificationDropdown } from "../dashboard/NotificationDropdown";
import { GlobalSearchModal } from "../dashboard/GlobalSearchModal";

interface TopBarProps {
  pageTitle: string;
  onMenuClick: () => void;
}

export function TopBar({ onMenuClick }: TopBarProps) {
  const { user, logout, hasPermission } = useAuth();
  const { success } = useToast();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    success("You have been signed out.");
    navigate("/login", { replace: true });
  };

  if (!user) return null;

  const initials = user.full_name
    ? user.full_name
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : user.username.slice(0, 2).toUpperCase();

  const roleDisplay = user.role.replace("_", " ");

  return (
    <>
      <header className="h-16 bg-white border-b border-surface-200/90 px-4 sm:px-6 flex items-center justify-between shrink-0 relative z-30 shadow-xs">
        {/* Left: Hamburger + Global Search Bar */}
        <div className="flex items-center gap-3 sm:gap-4 flex-1 max-w-xl">
          <button
            onClick={onMenuClick}
            className="p-2 rounded-xl text-navy-600 hover:bg-surface-100 transition-colors md:hidden"
            aria-label="Open sidebar"
          >
            <Menu size={20} />
          </button>

          {/* Search Bar Button (triggers modal) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full max-w-md flex items-center justify-between px-3.5 py-2 rounded-xl bg-surface-50 hover:bg-surface-100/90 border border-surface-200/80 text-navy-400 hover:text-navy-600 transition-all text-xs text-left group"
          >
            <div className="flex items-center gap-2.5 truncate">
              <Search size={15} className="text-navy-400 group-hover:text-navy-600 shrink-0" />
              <span className="truncate">Search students, staff, or modules...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] font-mono font-medium text-navy-400 bg-white rounded-md border border-surface-200 shadow-2xs shrink-0">
              Ctrl + K
            </kbd>
          </button>
        </div>

        {/* Right: Notifications + Profile + Sign Out */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-4">
          {/* Notifications Dropdown */}
          <NotificationDropdown />

          {/* User Profile Pill */}
          <div className="relative">
            <button
              onClick={() => setProfileOpen((o) => !o)}
              className="flex items-center gap-2.5 p-1 sm:px-2.5 sm:py-1.5 rounded-xl hover:bg-surface-100 transition-colors"
              aria-expanded={profileOpen}
            >
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-bold text-navy-900 truncate max-w-[130px]">
                  {user.full_name ? user.full_name.split(" ")[0] : user.username}
                </p>
                <p className="text-[10px] font-semibold text-navy-400 uppercase tracking-wider">
                  {user.role}
                </p>
              </div>
              <ChevronDown size={14} className="text-navy-400 hidden sm:block" />
            </button>

            {/* Profile Menu Popup */}
            {profileOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setProfileOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-56 bg-white rounded-2xl border border-surface-200 shadow-xl z-20 py-1.5 overflow-hidden">
                  <div className="px-4 py-3 border-b border-surface-100 bg-surface-50/50">
                    <p className="text-xs font-bold text-navy-950 truncate">{user.full_name || user.username}</p>
                    <p className="text-[11px] text-navy-400 truncate">{user.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                      {roleDisplay}
                    </span>
                  </div>
                  <button
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-navy-700 hover:bg-surface-50 transition-colors"
                    onClick={() => { setProfileOpen(false); navigate("/profile"); }}
                  >
                    <UserIcon size={14} className="text-navy-400" /> My Profile & Permissions
                  </button>
                  {hasPermission("settings.view") && (
                    <button
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-navy-700 hover:bg-surface-50 transition-colors border-t border-surface-100/60"
                      onClick={() => { setProfileOpen(false); navigate("/settings"); }}
                    >
                      <School size={14} className="text-navy-400" /> School Settings & Sessions
                    </button>
                  )}
                  <button
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-rose-600 hover:bg-rose-50 transition-colors border-t border-surface-100"
                    onClick={handleLogout}
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Quick Sign Out Icon Button */}
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 rounded-xl text-navy-400 hover:text-rose-600 hover:bg-rose-50 transition-colors hidden sm:block"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Global Search Modal */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
