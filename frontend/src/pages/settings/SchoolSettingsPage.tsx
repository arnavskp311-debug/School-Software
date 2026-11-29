// School Profile, Branding & Academic Session Settings Page

import { useState } from "react";
import {
  School as SchoolIcon,
  Calendar,
  Save,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { useSchool } from "../../contexts/SchoolContext";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../components/ui/Toast";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";

export function SchoolSettingsPage() {
  const { school, updateSchool, switchSession, addSession } = useSchool();
  const { hasPermission } = useAuth();
  const { success, error } = useToast();

  const canManageSettings = hasPermission("settings.manage");

  // Form State
  const [formData, setFormData] = useState({
    name: school.name,
    code: school.code || "DL-004",
    logo_text: school.logo_text || "SR",
    affiliation: school.affiliation || "CBSE Affiliated",
    address: school.address || "",
    phone: school.phone || "",
    email: school.email || "",
  });

  const [saving, setSaving] = useState(false);

  // New Session Form State
  const [newSessionName, setNewSessionName] = useState("");
  const [addingSession, setAddingSession] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageSettings) {
      error("You do not have permission to modify school settings.");
      return;
    }
    setSaving(true);
    try {
      await updateSchool(formData);
      success("School profile and branding updated successfully!");
    } catch (err: any) {
      error(err?.detail || "Failed to update school profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchSession = async (sessionName: string) => {
    if (!canManageSettings) {
      error("You do not have permission to switch academic sessions.");
      return;
    }
    try {
      await switchSession(sessionName);
      success(`Academic Session switched to ${sessionName}! All modules updated.`);
    } catch (err: any) {
      error(err?.detail || "Failed to switch academic session.");
    }
  };

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSessionName.trim()) return;
    setAddingSession(true);
    try {
      await addSession(newSessionName.trim());
      success(`Academic session ${newSessionName.trim()} created!`);
      setNewSessionName("");
    } catch (err: any) {
      error(err?.detail || "Failed to add academic session.");
    } finally {
      setAddingSession(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight flex items-center gap-2">
            <SchoolIcon className="text-blue-600" size={28} />
            <span>School Settings & Overview</span>
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 font-medium mt-1">
            Configure institutional profile, branding logo text, and manage academic sessions.
          </p>
        </div>

        {/* Current Active Session Badge */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold shadow-2xs">
          <Calendar size={15} className="text-blue-600" />
          <span>Active Session: {school.current_session}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: School Branding Profile Form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 border border-surface-200/90 shadow-sm space-y-5">
            <div className="border-b border-surface-100 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-navy-900">Institutional Identity & Branding</h2>
                <p className="text-xs text-navy-400 mt-0.5">Details reflected across dashboards, receipts, and headers</p>
              </div>
              <Building2 className="text-navy-300" size={22} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="School Full Name *"
                  id="school_name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Shaheed Rajpal DAV Public School"
                  disabled={!canManageSettings || saving}
                  required
                />
              </div>

              <div>
                <Input
                  label="School Code / Registration No."
                  id="school_code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="e.g. DL-004"
                  disabled={!canManageSettings || saving}
                />
              </div>

              <div>
                <Input
                  label="Logo Crest Initials (1-4 Chars) *"
                  id="logo_text"
                  value={formData.logo_text}
                  onChange={(e) => setFormData({ ...formData, logo_text: e.target.value.toUpperCase() })}
                  placeholder="e.g. SR"
                  maxLength={4}
                  disabled={!canManageSettings || saving}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Board Affiliation *"
                  id="affiliation"
                  value={formData.affiliation}
                  onChange={(e) => setFormData({ ...formData, affiliation: e.target.value })}
                  placeholder="e.g. CBSE Affiliated (Affiliation No. 2730104)"
                  disabled={!canManageSettings || saving}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <Input
                  label="Campus Address"
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Dayanand Vihar, Delhi - 110092"
                  disabled={!canManageSettings || saving}
                />
              </div>

              <div>
                <Input
                  label="Official Telephone"
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. +91 11 2237 0367"
                  disabled={!canManageSettings || saving}
                />
              </div>

              <div>
                <Input
                  label="Official Email"
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. contact@srdav.edu.in"
                  disabled={!canManageSettings || saving}
                />
              </div>
            </div>

            {canManageSettings ? (
              <div className="flex justify-end pt-3 border-t border-surface-100">
                <Button type="submit" variant="primary" loading={saving} disabled={saving} className="gap-2">
                  <Save size={15} /> Save School Profile
                </Button>
              </div>
            ) : (
              <p className="text-xs text-amber-600 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                You are viewing this configuration in read-only mode. Administrator permissions are required to modify school profile.
              </p>
            )}
          </form>

          {/* Live Preview Card */}
          <div className="bg-navy-950 rounded-2xl p-5 text-white shadow-md flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-navy-950 font-black text-lg shadow-md shrink-0">
                {formData.logo_text || "SR"}
              </div>
              <div>
                <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">Sidebar Branding Preview</p>
                <h3 className="text-sm font-bold text-white tracking-wide truncate max-w-sm">{formData.name || "Smart School ERP"}</h3>
                <p className="text-[11px] text-slate-300">{formData.affiliation || "CBSE Affiliated"} · Session: {school.current_session}</p>
              </div>
            </div>
            <div className="hidden sm:block text-right">
              <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2.5 py-1 rounded-full border border-blue-400/30 font-semibold">
                Live Dynamic Binding
              </span>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Academic Sessions Management */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-surface-200/90 shadow-sm space-y-4">
            <div className="border-b border-surface-100 pb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-navy-900">Academic Sessions</h2>
                <p className="text-xs text-navy-400 mt-0.5">Select or provision academic years</p>
              </div>
              <Calendar className="text-navy-300" size={20} />
            </div>

            {/* List of Sessions */}
            <div className="space-y-2.5">
              {school.available_sessions.map((sess) => {
                const isActive = sess.name === school.current_session;
                return (
                  <div
                    key={sess.name}
                    className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                      isActive
                        ? "bg-blue-50/70 border-blue-200 text-blue-950"
                        : "bg-surface-50 border-surface-200 text-navy-800 hover:bg-surface-100"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full ${isActive ? "bg-blue-600" : "bg-slate-300"}`} />
                      <div>
                        <p className="text-sm font-bold">{sess.name}</p>
                        <p className="text-[10px] text-navy-400">
                          {isActive ? "Currently Active Session" : "Archived / Future Session"}
                        </p>
                      </div>
                    </div>

                    {isActive ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs">
                        <CheckCircle2 size={12} /> Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSwitchSession(sess.name)}
                        disabled={!canManageSettings}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-50"
                      >
                        Set Active
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add New Session Form */}
            {canManageSettings && (
              <form onSubmit={handleAddSession} className="pt-3 border-t border-surface-100 space-y-2.5">
                <label className="text-xs font-semibold text-navy-700 block">Create Academic Session</label>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="e.g. 2026-27"
                    value={newSessionName}
                    onChange={(e) => setNewSessionName(e.target.value)}
                    disabled={addingSession}
                    className="text-xs"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    loading={addingSession}
                    disabled={addingSession || !newSessionName.trim()}
                    className="shrink-0 gap-1 text-xs"
                  >
                    <Plus size={14} /> Add
                  </Button>
                </div>
              </form>
            )}
          </div>

          {/* Quick Notice Card */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-surface-200 text-xs text-navy-600 space-y-2">
            <div className="flex items-center gap-2 font-bold text-navy-900">
              <ShieldCheck size={16} className="text-blue-600" />
              <span>Multi-Year Audit Consistency</span>
            </div>
            <p className="leading-relaxed">
              Switching the active academic session immediately updates filters in Admissions, Student Directories, and Fee demands across all logged-in staff members.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
