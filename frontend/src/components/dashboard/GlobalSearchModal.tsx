// Global Search Modal with Ctrl+K shortcut

import { useState, useEffect, useRef } from "react";
import { Search, X, ArrowRight, BookOpen, User, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { dashboardApi } from "../../services/api";
import type { SearchResultItem } from "../../types";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Handle Ctrl+K shortcut globally
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Trigger open if listener attached higher up
        }
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced search query
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timeout = setTimeout(async () => {
      try {
        const res = await dashboardApi.search(query);
        setResults(res.results || []);
        setSelectedIndex(0);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [query]);

  // Keyboard navigation through search results
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === "Enter" && results[selectedIndex]) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    }
  };

  const handleSelect = (item: SearchResultItem) => {
    onClose();
    navigate(item.route);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-navy-950/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-surface-200 overflow-hidden z-10 transition-all">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-surface-200">
          <Search size={18} className="text-navy-400 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent text-navy-900 placeholder-navy-400 text-sm focus:outline-none"
            placeholder="Search students, staff, or modules... (e.g. fees, attendance, aarav)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="p-1 rounded-md text-navy-400 hover:text-navy-600 hover:bg-surface-100 mr-1"
            >
              <X size={14} />
            </button>
          )}
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium text-navy-400 bg-surface-100 rounded border border-surface-200">
            ESC
          </span>
        </div>

        {/* Results Container */}
        <div className="max-h-80 overflow-y-auto p-2">
          {loading && (
            <div className="py-8 text-center text-sm text-navy-400">
              <div className="inline-block w-5 h-5 border-2 border-navy-500 border-t-transparent rounded-full animate-spin mb-2" />
              <p>Searching school directory...</p>
            </div>
          )}

          {!loading && query.length >= 2 && results.length === 0 && (
            <div className="py-8 text-center text-navy-500">
              <p className="text-sm font-medium">No matches found for "{query}"</p>
              <p className="text-xs text-navy-400 mt-1">Try searching for modules like 'fees', 'attendance', or student names.</p>
            </div>
          )}

          {!loading && query.length < 2 && (
            <div className="p-4 text-xs text-navy-500 space-y-2">
              <p className="font-semibold text-navy-400 uppercase tracking-wider text-[10px]">Quick Navigation</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { name: "Attendance Register", route: "/attendance" },
                  { name: "Fees & Accounts", route: "/fees" },
                  { name: "Admissions Desk", route: "/admissions" },
                  { name: "CBSE Report Cards", route: "/reports" },
                ].map((item) => (
                  <button
                    key={item.route}
                    onClick={() => { onClose(); navigate(item.route); }}
                    className="flex items-center gap-2 p-2 rounded-lg bg-surface-50 hover:bg-surface-100 text-left text-navy-700 transition-colors"
                  >
                    <BookOpen size={14} className="text-navy-400" />
                    <span>{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!loading && results.length > 0 && (
            <ul className="space-y-1">
              {results.map((item, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                        isSelected
                          ? "bg-navy-50 text-navy-950 font-medium border border-navy-200/60"
                          : "text-navy-700 hover:bg-surface-50"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-lg shrink-0 ${
                          item.category === "Module"
                            ? "bg-blue-50 text-blue-600"
                            : "bg-emerald-50 text-emerald-600"
                        }`}>
                          {item.category === "Module" ? <BookOpen size={16} /> : <User size={16} />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{item.title}</p>
                          <p className="text-xs text-navy-400 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-surface-100 text-navy-500">
                          {item.category}
                        </span>
                        {isSelected && <ArrowRight size={14} className="text-navy-500" />}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-surface-50 border-t border-surface-200 flex items-center justify-between text-[11px] text-navy-400">
          <div className="flex items-center gap-2">
            <span>Navigate <kbd className="px-1 py-0.5 bg-white border rounded">↑</kbd> <kbd className="px-1 py-0.5 bg-white border rounded">↓</kbd></span>
            <span>Select <kbd className="px-1 py-0.5 bg-white border rounded">↵</kbd></span>
          </div>
          <div className="flex items-center gap-1">
            <Sparkles size={12} className="text-amber-500" />
            <span>Smart School Search</span>
          </div>
        </div>
      </div>
    </div>
  );
}
