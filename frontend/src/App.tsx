import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./features/dashboard/Dashboard";
import "./styles/index.css";

type Page = "dashboard" | string;

function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="card text-center py-16">
      <p className="text-2xl mb-2">🚧</p>
      <h2 className="text-navy-700">{name}</h2>
      <p className="text-sm text-navy-400 mt-1">This module will be built in an upcoming sprint.</p>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState<Page>("dashboard");

  const renderPage = () => {
    if (page === "dashboard") return <Dashboard />;
    return <PlaceholderPage name={page.charAt(0).toUpperCase() + page.slice(1)} />;
  };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-100">
      {/* Sidebar */}
      <Sidebar active={page} onSelect={setPage} />

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-surface-300 px-6 flex items-center justify-between shrink-0">
          <span className="text-sm font-semibold text-navy-800">
            Shaheed Rajpal DAV Public School
          </span>
          <div className="flex items-center gap-3">
            <span className="text-xs text-navy-400">Session 2026–27</span>
            <div className="w-8 h-8 rounded-full bg-navy-100 flex items-center justify-center text-xs font-bold text-navy-700">
              SA
            </div>
          </div>
        </header>

        {/* Page area */}
        <main className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
