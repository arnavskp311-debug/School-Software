// Context for configurable School Branding and Academic Session

import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { settingsApi } from "../services/api";
import type { SchoolSettings, AcademicSession } from "../types";
import { useAuth } from "./AuthContext";

interface SchoolContextType {
  school: SchoolSettings;
  loading: boolean;
  updateSchool: (data: Partial<SchoolSettings>) => Promise<SchoolSettings>;
  switchSession: (sessionName: string) => Promise<void>;
  addSession: (name: string, startDate?: string, endDate?: string) => Promise<AcademicSession>;
  refresh: () => Promise<void>;
}

const DEFAULT_SCHOOL: SchoolSettings = {
  id: 1,
  name: "Shaheed Rajpal DAV Public School",
  code: "DL-004",
  logo_text: "SR",
  logo_url: undefined,
  affiliation: "CBSE Affiliated",
  address: "Dayanand Vihar, Delhi - 110092",
  phone: "+91 11 2237 0367",
  email: "contact@srdav.edu.in",
  current_session: "2025-26",
  available_sessions: [
    { id: 1, school_id: 1, name: "2025-26", is_current: true },
    { id: 2, school_id: 1, name: "2026-27", is_current: false },
  ],
};

const SchoolContext = createContext<SchoolContextType | undefined>(undefined);

export function SchoolProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [school, setSchool] = useState<SchoolSettings>(DEFAULT_SCHOOL);
  const [loading, setLoading] = useState(false);

  const fetchSettings = async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await settingsApi.getSchool();
      if (res && res.name) {
        setSchool(res);
      }
    } catch (err) {
      // Keep DEFAULT_SCHOOL if unauthenticated or offline
      console.warn("Using default school profile:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [isAuthenticated]);

  const updateSchool = async (data: Partial<SchoolSettings>): Promise<SchoolSettings> => {
    const updated = await settingsApi.updateSchool(data);
    setSchool(updated);
    return updated;
  };

  const switchSession = async (sessionName: string): Promise<void> => {
    const updated = await settingsApi.updateSchool({ current_session: sessionName });
    setSchool(updated);
  };

  const addSession = async (
    name: string,
    startDate?: string,
    endDate?: string
  ): Promise<AcademicSession> => {
    const created = await settingsApi.createSession({
      name,
      start_date: startDate,
      end_date: endDate,
      is_current: false,
    });
    await fetchSettings();
    return created;
  };

  return (
    <SchoolContext.Provider
      value={{
        school,
        loading,
        updateSchool,
        switchSession,
        addSession,
        refresh: fetchSettings,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) {
    throw new Error("useSchool must be used within a SchoolProvider");
  }
  return ctx;
}
