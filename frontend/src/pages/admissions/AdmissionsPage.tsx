// Student Admission & Enquiry Management Module — Day 4

import { useState, useEffect } from "react";
import {
  UserPlus,
  FileText,
  CheckCircle2,
  Award,
  Search,
  ArrowRight,
  Upload,
  Check,
  X,
  RefreshCw,
  Plus,
  Phone,
  Building,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useSchool } from "../../contexts/SchoolContext";
import { useToast } from "../../components/ui/Toast";
import { Spinner } from "../../components/ui/Spinner";
import { admissionApi } from "../../services/api";
import type {
  AdmissionDashboardSummary,
  Enquiry,
  AdmissionApplication,
} from "../../types";

const CLASSES = [
  "Pre-Primary", "Class 1", "Class 2", "Class 3", "Class 4",
  "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"
];

export function AdmissionsPage() {
  const { hasPermission } = useAuth();
  const { school } = useSchool();
  const { success, error, info } = useToast();

  const [activeTab, setActiveTab] = useState<"overview" | "enquiries" | "applications" | "review">("overview");
  const [summary, setSummary] = useState<AdmissionDashboardSummary | null>(null);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Modals
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<AdmissionApplication | null>(null);
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [uploadDocModalOpen, setUploadDocModalOpen] = useState(false);
  const [rejectReasonModalOpen, setRejectReasonModalOpen] = useState(false);
  const [rejectActionType, setRejectActionType] = useState<"app" | "doc" | "correction">("app");
  const [rejectReason, setRejectReason] = useState("");
  const [targetDocId, setTargetDocId] = useState<number | null>(null);

  // New Enquiry Form State
  const [newEnquiry, setNewEnquiry] = useState({
    student_name: "",
    date_of_birth: "2018-05-15",
    gender: "Male",
    interested_class: "Class 1",
    academic_session: school.current_session || "2025-26",
    contact_number: "",
    father_name: "",
    mother_name: "",
    email: "",
    address: "",
    enquiry_source: "Walk-in",
    remarks: "",
  });

  // New Application Form State
  const [newApp, setNewApp] = useState({
    student_name: "",
    date_of_birth: "2018-05-15",
    gender: "Male",
    nationality: "Indian",
    category: "General",
    requested_class: "Class 1",
    academic_session: school.current_session || "2025-26",
    contact_number: "",
    father_name: "",
    mother_name: "",
    email: "",
    address: "",
    previous_school: "",
  });

  // New Doc Upload State
  const [selectedDocType, setSelectedDocType] = useState("Birth Certificate");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const canCreate = hasPermission("admissions.create");
  const canApprove = hasPermission("admissions.approve");
  const canVerify = hasPermission("admissions.verify_documents");

  const loadAll = async () => {
    try {
      setLoading(true);
      const [sumRes, enqRes, appRes] = await Promise.all([
        admissionApi.getSummary().catch(() => null),
        admissionApi.getEnquiries().catch(() => []),
        admissionApi.getApplications().catch(() => []),
      ]);
      setSummary(sumRes);
      setEnquiries(enqRes);
      setApplications(appRes);
    } catch (err: any) {
      console.error(err);
      error("Failed to load admission data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Filtered Lists
  const filteredEnquiries = enquiries.filter((e) => {
    const matchSearch =
      !searchQuery ||
      e.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.enquiry_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.contact_number.includes(searchQuery);
    const matchClass = !classFilter || e.interested_class === classFilter;
    const matchStatus = !statusFilter || e.status === statusFilter;
    return matchSearch && matchClass && matchStatus;
  });

  const filteredApplications = applications.filter((a) => {
    const matchSearch =
      !searchQuery ||
      a.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.application_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.contact_number.includes(searchQuery);
    const matchClass = !classFilter || a.requested_class === classFilter;
    const matchStatus = !statusFilter || a.status === statusFilter;
    return matchSearch && matchClass && matchStatus;
  });

  // Handlers
  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await admissionApi.createEnquiry(newEnquiry);
      success(`Enquiry ${created.enquiry_number} recorded successfully!`);
      setEnquiryModalOpen(false);
      setNewEnquiry({
        student_name: "",
        date_of_birth: "2018-05-15",
        gender: "Male",
        interested_class: "Class 1",
        academic_session: school.current_session || "2025-26",
        contact_number: "",
        father_name: "",
        mother_name: "",
        email: "",
        address: "",
        enquiry_source: "Walk-in",
        remarks: "",
      });
      loadAll();
    } catch (err: any) {
      error(err?.detail || "Failed to create enquiry");
    }
  };

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await admissionApi.createApplication(newApp);
      success(`Application ${created.application_number} draft created!`);
      setAppModalOpen(false);
      loadAll();
    } catch (err: any) {
      error(err?.detail || "Failed to create application");
    }
  };

  const handleConvertEnquiry = async (enquiryId: number) => {
    try {
      const app = await admissionApi.convertEnquiry(enquiryId);
      success(`Enquiry converted into Application ${app.application_number}!`);
      setSelectedEnquiry(null);
      loadAll();
      setActiveTab("applications");
    } catch (err: any) {
      error(err?.detail || "Failed to convert enquiry");
    }
  };

  const handleSubmitApplication = async (appId: number) => {
    try {
      await admissionApi.submitApplication(appId);
      success("Application submitted for school review!");
      loadAll();
      if (selectedApp && selectedApp.id === appId) {
        const updated = await admissionApi.getApplication(appId);
        setSelectedApp(updated);
      }
    } catch (err: any) {
      error(err?.detail || "Failed to submit application");
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !selectedFile) {
      error("Please choose a file to upload");
      return;
    }
    try {
      await admissionApi.uploadDocument(selectedApp.id, selectedDocType, selectedFile);
      success(`Uploaded ${selectedDocType} successfully!`);
      setUploadDocModalOpen(false);
      setSelectedFile(null);
      const updated = await admissionApi.getApplication(selectedApp.id);
      setSelectedApp(updated);
      loadAll();
    } catch (err: any) {
      error(err?.detail || "Upload failed");
    }
  };

  const handleVerifyDoc = async (docId: number) => {
    try {
      await admissionApi.verifyDocument(docId, "Verified by Review Committee");
      success("Document marked as verified!");
      if (selectedApp) {
        const updated = await admissionApi.getApplication(selectedApp.id);
        setSelectedApp(updated);
      }
      loadAll();
    } catch (err: any) {
      error(err?.detail || "Verification failed");
    }
  };

  const handleRejectDocModal = (docId: number) => {
    setTargetDocId(docId);
    setRejectActionType("doc");
    setRejectReason("");
    setRejectReasonModalOpen(true);
  };

  const handleRejectAppModal = () => {
    setRejectActionType("app");
    setRejectReason("");
    setRejectReasonModalOpen(true);
  };

  const handleRequestCorrectionModal = () => {
    setRejectActionType("correction");
    setRejectReason("");
    setRejectReasonModalOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      error("Reason is mandatory");
      return;
    }
    try {
      if (rejectActionType === "doc" && targetDocId) {
        await admissionApi.rejectDocument(targetDocId, rejectReason);
        success("Document rejected");
      } else if (rejectActionType === "app" && selectedApp) {
        await admissionApi.rejectApplication(selectedApp.id, rejectReason);
        success("Application rejected");
      } else if (rejectActionType === "correction" && selectedApp) {
        await admissionApi.requestCorrection(selectedApp.id, rejectReason);
        info("Application returned for correction");
      }
      setRejectReasonModalOpen(false);
      if (selectedApp) {
        const updated = await admissionApi.getApplication(selectedApp.id);
        setSelectedApp(updated);
      }
      loadAll();
    } catch (err: any) {
      error(err?.detail || "Action failed");
    }
  };

  const handleApproveAdmission = async (appId: number) => {
    try {
      const res = await admissionApi.approveApplication(appId, "All eligibility & documents approved by Principal");
      success(`🎉 Admission Confirmed! Admission No: ${res.admission_number}`);
      if (selectedApp && selectedApp.id === appId) {
        const updated = await admissionApi.getApplication(appId);
        setSelectedApp(updated);
      }
      loadAll();
    } catch (err: any) {
      error(err?.detail || "Approval failed");
    }
  };

  if (loading && !summary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Spinner size="lg" />
        <p className="text-xs font-semibold text-navy-500">Loading admission records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── Top Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-950 tracking-tight">
            Student Admission & Enquiries
          </h1>
          <p className="text-xs sm:text-sm text-navy-500 font-medium mt-1">
            {school.name} · {school.affiliation || "CBSE Affiliated"} · Academic Session {school.current_session}
          </p>
        </div>

        {/* Action Buttons */}
        {canCreate && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setEnquiryModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 border border-surface-300 text-navy-800 text-xs font-bold transition-all shadow-2xs"
            >
              <UserPlus size={15} />
              <span>+ New Enquiry</span>
            </button>
            <button
              onClick={() => setAppModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm shadow-blue-600/20"
            >
              <Plus size={15} />
              <span>+ New Application</span>
            </button>
          </div>
        )}
      </div>

      {/* ── Tab Navigation Bar ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 border-b border-surface-200 overflow-x-auto pb-1">
        {[
          { key: "overview", label: "Overview & Funnel", icon: Building },
          { key: "enquiries", label: `Enquiries (${enquiries.length})`, icon: Phone },
          { key: "applications", label: `Applications (${applications.length})`, icon: FileText },
          { key: "review", label: "Verification & Review Desk", icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all whitespace-nowrap ${
                isActive
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-navy-500 hover:text-navy-800 hover:border-surface-300"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Tab 1: Overview & Dashboard ─────────────────────────────────────── */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* 8 Metric KPI Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {[
              { title: "Total Enquiries", val: summary?.total_enquiries ?? 0, color: "text-blue-600 bg-blue-50 border-blue-100" },
              { title: "New Enquiries", val: summary?.new_enquiries ?? 0, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
              { title: "Applications Submitted", val: summary?.applications_submitted ?? 0, color: "text-purple-600 bg-purple-50 border-purple-100" },
              { title: "Under Review", val: summary?.under_review ?? 0, color: "text-amber-600 bg-amber-50 border-amber-100" },
              { title: "Documents Pending", val: summary?.documents_pending ?? 0, color: "text-orange-600 bg-orange-50 border-orange-100" },
              { title: "Approved Applications", val: summary?.approved_applications ?? 0, color: "text-teal-600 bg-teal-50 border-teal-100" },
              { title: "Confirmed Admissions", val: summary?.confirmed_admissions ?? 0, color: "text-emerald-700 bg-emerald-100/60 border-emerald-200" },
              { title: "Rejected", val: summary?.rejected_applications ?? 0, color: "text-rose-600 bg-rose-50 border-rose-100" },
            ].map((card) => (
              <div key={card.title} className={`p-4 rounded-2xl border ${card.color} shadow-2xs`}>
                <p className="text-[11px] font-semibold opacity-80 uppercase tracking-wide">{card.title}</p>
                <p className="text-2xl font-black mt-1 leading-none">{card.val}</p>
              </div>
            ))}
          </div>

          {/* Quick lists row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Recent Enquiries */}
            <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-bold text-navy-950 text-sm">Recent Enquiries</h3>
                <button
                  onClick={() => setActiveTab("enquiries")}
                  className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  View All <ArrowRight size={12} />
                </button>
              </div>
              {enquiries.length === 0 ? (
                <p className="text-xs text-navy-400 py-6 text-center">No enquiries recorded yet.</p>
              ) : (
                <div className="divide-y divide-surface-100">
                  {enquiries.slice(0, 4).map((e) => (
                    <div key={e.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-navy-900">{e.student_name}</p>
                        <p className="text-[11px] text-navy-400">{e.interested_class} · Phone: {e.contact_number}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-blue-50 text-blue-700">
                        {e.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Applications */}
            <div className="bg-white rounded-2xl p-5 border border-surface-200/90 shadow-sm">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-bold text-navy-950 text-sm">Recent Applications</h3>
                <button
                  onClick={() => setActiveTab("applications")}
                  className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  View All <ArrowRight size={12} />
                </button>
              </div>
              {applications.length === 0 ? (
                <p className="text-xs text-navy-400 py-6 text-center">No applications submitted yet.</p>
              ) : (
                <div className="divide-y divide-surface-100">
                  {applications.slice(0, 4).map((a) => (
                    <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-navy-900">{a.student_name}</p>
                        <p className="text-[11px] text-navy-400">{a.application_number} · {a.requested_class}</p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        a.status === "ADMISSION_CONFIRMED"
                          ? "bg-emerald-100 text-emerald-800"
                          : a.status === "REJECTED"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-surface-200 text-navy-700"
                      }`}>
                        {a.status.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 2: Enquiries List ────────────────────────────────────────────── */}
      {activeTab === "enquiries" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-surface-200 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search size={15} className="absolute left-3 top-3 text-navy-400" />
              <input
                type="text"
                placeholder="Search name, phone, enquiry #"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-surface-200 bg-surface-50 text-navy-700 font-medium"
              >
                <option value="">All Classes</option>
                {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-surface-200 bg-surface-50 text-navy-700 font-medium"
              >
                <option value="">All Statuses</option>
                <option value="NEW">New</option>
                <option value="CONTACTED">Contacted</option>
                <option value="CONVERTED">Converted</option>
                <option value="CLOSED">Closed</option>
              </select>

              <button
                onClick={loadAll}
                className="p-2 rounded-xl border border-surface-200 hover:bg-surface-100 text-navy-600"
                title="Refresh"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {/* Enquiries Table */}
          <div className="bg-white rounded-2xl border border-surface-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-50 text-navy-500 font-semibold border-b border-surface-200">
                  <tr>
                    <th className="px-4 py-3">Enquiry No</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Father / Guardian</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 text-navy-800">
                  {filteredEnquiries.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-navy-400">
                        No enquiries matching the criteria. Click "+ New Enquiry" to add one.
                      </td>
                    </tr>
                  ) : (
                    filteredEnquiries.map((e) => (
                      <tr key={e.id} className="hover:bg-surface-50/80 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-navy-900">{e.enquiry_number}</td>
                        <td className="px-4 py-3 font-semibold">{e.student_name}</td>
                        <td className="px-4 py-3">{e.interested_class}</td>
                        <td className="px-4 py-3">{e.father_name || "—"}</td>
                        <td className="px-4 py-3 font-mono">{e.contact_number}</td>
                        <td className="px-4 py-3">{e.enquiry_source}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            e.status === "NEW" ? "bg-blue-100 text-blue-800" :
                            e.status === "CONVERTED" ? "bg-emerald-100 text-emerald-800" :
                            "bg-surface-200 text-navy-700"
                          }`}>
                            {e.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1">
                          <button
                            onClick={() => setSelectedEnquiry(e)}
                            className="px-2 py-1 rounded bg-surface-100 hover:bg-surface-200 text-navy-700 font-semibold"
                          >
                            Details
                          </button>
                          {e.status !== "CONVERTED" && canCreate && (
                            <button
                              onClick={() => handleConvertEnquiry(e.id)}
                              className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold"
                            >
                              Convert to App
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 3: Applications List ─────────────────────────────────────────── */}
      {activeTab === "applications" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-surface-200 shadow-2xs">
            <div className="relative w-full sm:w-72">
              <Search size={15} className="absolute left-3 top-3 text-navy-400" />
              <input
                type="text"
                placeholder="Search name, phone, application #"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-surface-200 bg-surface-50 text-navy-700 font-medium"
              >
                <option value="">All Classes</option>
                {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-surface-200 bg-surface-50 text-navy-700 font-medium"
              >
                <option value="">All Statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="APPROVED">Approved</option>
                <option value="ADMISSION_CONFIRMED">Admission Confirmed</option>
                <option value="REJECTED">Rejected</option>
              </select>

              <button
                onClick={loadAll}
                className="p-2 rounded-xl border border-surface-200 hover:bg-surface-100 text-navy-600"
                title="Refresh"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>

          {/* Applications Table */}
          <div className="bg-white rounded-2xl border border-surface-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-50 text-navy-500 font-semibold border-b border-surface-200">
                  <tr>
                    <th className="px-4 py-3">App No</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Docs Attached</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Admission No</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 text-navy-800">
                  {filteredApplications.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-8 text-center text-navy-400">
                        No applications found. You can convert an enquiry or create a direct application.
                      </td>
                    </tr>
                  ) : (
                    filteredApplications.map((a) => (
                      <tr key={a.id} className="hover:bg-surface-50/80 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-navy-900">{a.application_number}</td>
                        <td className="px-4 py-3 font-semibold">{a.student_name}</td>
                        <td className="px-4 py-3">{a.requested_class}</td>
                        <td className="px-4 py-3 font-mono">{a.contact_number}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-surface-100 text-navy-600 font-bold">
                            {a.documents?.length || 0} Docs
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            a.status === "ADMISSION_CONFIRMED" ? "bg-emerald-100 text-emerald-800" :
                            a.status === "SUBMITTED" ? "bg-blue-100 text-blue-800" :
                            a.status === "REJECTED" ? "bg-rose-100 text-rose-800" :
                            "bg-surface-200 text-navy-700"
                          }`}>
                            {a.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                          {a.admission_number || "—"}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1">
                          <button
                            onClick={() => setSelectedApp(a)}
                            className="px-2.5 py-1 rounded bg-surface-100 hover:bg-surface-200 text-navy-800 font-semibold"
                          >
                            Review
                          </button>
                          {a.status === "DRAFT" && (
                            <button
                              onClick={() => handleSubmitApplication(a.id)}
                              className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold"
                            >
                              Submit
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Tab 4: Review & Verification Desk ────────────────────────────────── */}
      {activeTab === "review" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Applications Queue */}
          <div className="lg:col-span-1 bg-white rounded-2xl p-4 border border-surface-200 shadow-sm">
            <h3 className="font-bold text-navy-950 text-sm mb-3">Verification Queue</h3>
            <div className="space-y-2 max-h-[600px] overflow-y-auto">
              {applications.length === 0 ? (
                <p className="text-xs text-navy-400 py-4 text-center">No applications waiting.</p>
              ) : (
                applications.map((app) => (
                  <div
                    key={app.id}
                    onClick={() => setSelectedApp(app)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      selectedApp?.id === app.id
                        ? "border-blue-600 bg-blue-50/50 shadow-xs"
                        : "border-surface-200 hover:bg-surface-50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-navy-900">{app.application_number}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-surface-200 text-navy-700">
                        {app.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-navy-800 mt-1">{app.student_name}</p>
                    <p className="text-[11px] text-navy-500">{app.requested_class} · {app.contact_number}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Active Application Inspector */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-surface-200 shadow-sm flex flex-col justify-between">
            {selectedApp ? (
              <div className="space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-surface-200 pb-3">
                  <div>
                    <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      {selectedApp.application_number}
                    </span>
                    <h2 className="text-xl font-extrabold text-navy-950 mt-1">{selectedApp.student_name}</h2>
                    <p className="text-xs text-navy-400">DOB: {selectedApp.date_of_birth} · Class: {selectedApp.requested_class} · {selectedApp.gender}</p>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    selectedApp.status === "ADMISSION_CONFIRMED" ? "bg-emerald-100 text-emerald-800" :
                    selectedApp.status === "REJECTED" ? "bg-rose-100 text-rose-800" :
                    "bg-blue-100 text-blue-800"
                  }`}>
                    {selectedApp.status.replace("_", " ")}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-surface-50 space-y-1">
                    <p className="text-[10px] uppercase font-bold text-navy-400">Parent / Guardian</p>
                    <p className="font-semibold text-navy-900">Father: {selectedApp.father_name || "—"}</p>
                    <p className="font-semibold text-navy-900">Mother: {selectedApp.mother_name || "—"}</p>
                    <p className="text-navy-600">Phone: {selectedApp.contact_number}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface-50 space-y-1">
                    <p className="text-[10px] uppercase font-bold text-navy-400">Residential Address</p>
                    <p className="text-navy-700 leading-snug">{selectedApp.address}</p>
                    {selectedApp.previous_school && (
                      <p className="text-navy-500 mt-1">Prev School: {selectedApp.previous_school}</p>
                    )}
                  </div>
                </div>

                {/* Attached Documents Section */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-bold text-xs text-navy-900 uppercase tracking-wide">
                      Verification Documents ({selectedApp.documents?.length || 0})
                    </h4>
                    {canCreate && (
                      <button
                        onClick={() => setUploadDocModalOpen(true)}
                        className="text-xs text-blue-600 font-bold hover:underline flex items-center gap-1"
                      >
                        <Upload size={13} /> + Upload Document
                      </button>
                    )}
                  </div>

                  {(!selectedApp.documents || selectedApp.documents.length === 0) ? (
                    <div className="p-4 rounded-xl border border-dashed border-surface-300 text-center text-xs text-navy-400">
                      No documents uploaded yet. Upload Birth Certificate or Photo to proceed with verification.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedApp.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between p-3 rounded-xl border border-surface-200 bg-surface-50/60 text-xs"
                        >
                          <div>
                            <p className="font-bold text-navy-900">{doc.document_type}</p>
                            <p className="text-[10px] text-navy-400 font-mono truncate max-w-xs">{doc.original_filename} ({(doc.file_size / 1024).toFixed(0)} KB)</p>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              doc.verification_status === "VERIFIED" ? "bg-emerald-100 text-emerald-800" :
                              doc.verification_status === "REJECTED" ? "bg-rose-100 text-rose-800" :
                              "bg-amber-100 text-amber-800"
                            }`}>
                              {doc.verification_status}
                            </span>

                            {canVerify && doc.verification_status === "PENDING" && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleVerifyDoc(doc.id)}
                                  className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                                  title="Verify Document"
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  onClick={() => handleRejectDocModal(doc.id)}
                                  className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white"
                                  title="Reject Document"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Final Decision Bar */}
                {selectedApp.status !== "ADMISSION_CONFIRMED" && selectedApp.status !== "REJECTED" && (
                  <div className="pt-4 border-t border-surface-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleRejectAppModal}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                      >
                        Reject Application
                      </button>
                      <button
                        onClick={handleRequestCorrectionModal}
                        className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold"
                      >
                        Request Correction
                      </button>
                    </div>

                    {canApprove && (
                      <button
                        onClick={() => handleApproveAdmission(selectedApp.id)}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 flex items-center gap-2"
                      >
                        <CheckCircle2 size={16} />
                        <span>Approve Admission & Generate Student ID</span>
                      </button>
                    )}
                  </div>
                )}

                {selectedApp.status === "ADMISSION_CONFIRMED" && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
                    ✅ Admission Confirmed with Student ID: <strong>{selectedApp.admission_number}</strong>. Student profile is active in the school register.
                  </div>
                )}
              </div>
            ) : (
              <div className="py-24 text-center text-navy-400 text-xs">
                Select an application from the queue on the left to verify documents and review admission.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Modal: New Enquiry ──────────────────────────────────────────────── */}
      {enquiryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-surface-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-surface-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-navy-950">Add Student Admission Enquiry</h3>
              <button onClick={() => setEnquiryModalOpen(false)} className="p-1 text-navy-400 hover:text-navy-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateEnquiry} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-navy-700 mb-1">Student Full Name *</label>
                <input
                  required
                  type="text"
                  value={newEnquiry.student_name}
                  onChange={(e) => setNewEnquiry({ ...newEnquiry, student_name: e.target.value })}
                  placeholder="e.g. [DEMO] Pupil Alpha (Fictional Sample)"
                  className="w-full px-3 py-2 rounded-xl border border-surface-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Date of Birth *</label>
                  <input
                    required
                    type="date"
                    value={newEnquiry.date_of_birth}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, date_of_birth: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Gender *</label>
                  <select
                    value={newEnquiry.gender}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Interested Class *</label>
                  <select
                    value={newEnquiry.interested_class}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, interested_class: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  >
                    {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Enquiry Source</label>
                  <select
                    value={newEnquiry.enquiry_source}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, enquiry_source: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  >
                    <option>Walk-in</option>
                    <option>Phone</option>
                    <option>Website</option>
                    <option>Referral</option>
                    <option>Social media</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Primary Contact Mobile *</label>
                  <input
                    required
                    type="tel"
                    value={newEnquiry.contact_number}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, contact_number: e.target.value })}
                    placeholder="10-digit number"
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={newEnquiry.father_name}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, father_name: e.target.value })}
                    placeholder="Father / Guardian"
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-navy-700 mb-1">Residential Address</label>
                <input
                  type="text"
                  value={newEnquiry.address}
                  onChange={(e) => setNewEnquiry({ ...newEnquiry, address: e.target.value })}
                  placeholder="Colony / Area, Delhi"
                  className="w-full px-3 py-2 rounded-xl border border-surface-300"
                />
              </div>

              <div className="pt-3 border-t border-surface-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEnquiryModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 text-navy-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Save Enquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: New Application ──────────────────────────────────────────── */}
      {appModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-surface-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-surface-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-navy-950">Direct Admission Application</h3>
              <button onClick={() => setAppModalOpen(false)} className="p-1 text-navy-400 hover:text-navy-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateApplication} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-navy-700 mb-1">Student Full Name *</label>
                <input
                  required
                  type="text"
                  value={newApp.student_name}
                  onChange={(e) => setNewApp({ ...newApp, student_name: e.target.value })}
                  placeholder="e.g. Diya Kapoor"
                  className="w-full px-3 py-2 rounded-xl border border-surface-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Date of Birth *</label>
                  <input
                    required
                    type="date"
                    value={newApp.date_of_birth}
                    onChange={(e) => setNewApp({ ...newApp, date_of_birth: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Gender *</label>
                  <select
                    value={newApp.gender}
                    onChange={(e) => setNewApp({ ...newApp, gender: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  >
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Applying For Class *</label>
                  <select
                    value={newApp.requested_class}
                    onChange={(e) => setNewApp({ ...newApp, requested_class: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  >
                    {CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Contact Number *</label>
                  <input
                    required
                    type="tel"
                    value={newApp.contact_number}
                    onChange={(e) => setNewApp({ ...newApp, contact_number: e.target.value })}
                    placeholder="Primary Mobile"
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={newApp.father_name}
                    onChange={(e) => setNewApp({ ...newApp, father_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-700 mb-1">Mother's Name</label>
                  <input
                    type="text"
                    value={newApp.mother_name}
                    onChange={(e) => setNewApp({ ...newApp, mother_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-surface-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-navy-700 mb-1">Full Residential Address *</label>
                <textarea
                  required
                  rows={2}
                  value={newApp.address}
                  onChange={(e) => setNewApp({ ...newApp, address: e.target.value })}
                  placeholder="Permanent / Local residential address"
                  className="w-full px-3 py-2 rounded-xl border border-surface-300"
                />
              </div>

              <div className="pt-3 border-t border-surface-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAppModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-100 hover:bg-surface-200 text-navy-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Save Draft Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Upload Document ─────────────────────────────────────────── */}
      {uploadDocModalOpen && selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-surface-200">
            <div className="flex items-center justify-between border-b border-surface-200 pb-2.5 mb-3.5">
              <h3 className="font-bold text-sm text-navy-950">Upload Verification Document</h3>
              <button onClick={() => setUploadDocModalOpen(false)} className="text-navy-400 hover:text-navy-600">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleUploadDocument} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-navy-700 mb-1">Document Type *</label>
                <select
                  value={selectedDocType}
                  onChange={(e) => setSelectedDocType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-surface-300"
                >
                  <option>Birth Certificate</option>
                  <option>Student Photograph</option>
                  <option>Previous School Report Card</option>
                  <option>Transfer Certificate (TC)</option>
                  <option>Address Proof</option>
                  <option>Parent ID Proof</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-navy-700 mb-1">Choose File (PDF, PNG, JPG &lt; 5MB) *</label>
                <input
                  required
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full px-2 py-1.5 rounded-xl border border-surface-300 bg-surface-50 text-[11px]"
                />
              </div>

              <div className="pt-3 border-t border-surface-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUploadDocModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl bg-surface-100 text-navy-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Upload & Attach
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Rejection / Correction Reason ────────────────────────────── */}
      {rejectReasonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-surface-200">
            <h3 className="font-bold text-sm text-navy-950 mb-2">
              {rejectActionType === "doc" ? "Reject Document" :
               rejectActionType === "correction" ? "Request Correction" : "Reject Application"}
            </h3>
            <p className="text-xs text-navy-500 mb-3">
              Please state the specific reason. This is recorded in the official audit history.
            </p>
            <textarea
              required
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter rejection or correction rationale..."
              className="w-full p-2.5 rounded-xl border border-surface-300 text-xs focus:ring-1 focus:ring-rose-500 mb-3"
            />
            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setRejectReasonModalOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-surface-100 text-navy-700 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Enquiry Details & Conversion ─────────────────────────────── */}
      {selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-surface-200 text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-surface-200 pb-2.5">
              <div>
                <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  {selectedEnquiry.enquiry_number}
                </span>
                <h3 className="font-bold text-base text-navy-950 mt-1">{selectedEnquiry.student_name}</h3>
              </div>
              <button onClick={() => setSelectedEnquiry(null)} className="text-navy-400 hover:text-navy-600">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5">
              <p><strong>Applying For:</strong> {selectedEnquiry.interested_class} ({selectedEnquiry.academic_session})</p>
              <p><strong>Date of Birth:</strong> {selectedEnquiry.date_of_birth} ({selectedEnquiry.gender})</p>
              <p><strong>Father / Guardian:</strong> {selectedEnquiry.father_name || "—"}</p>
              <p><strong>Contact Phone:</strong> {selectedEnquiry.contact_number}</p>
              <p><strong>Address:</strong> {selectedEnquiry.address || "—"}</p>
              <p><strong>Source:</strong> {selectedEnquiry.enquiry_source}</p>
              {selectedEnquiry.remarks && <p><strong>Remarks:</strong> {selectedEnquiry.remarks}</p>}
            </div>

            <div className="pt-3 border-t border-surface-200 flex justify-end gap-2">
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="px-3 py-1.5 rounded-xl bg-surface-100 text-navy-700 font-semibold"
              >
                Close
              </button>
              {selectedEnquiry.status !== "CONVERTED" && canCreate && (
                <button
                  onClick={() => handleConvertEnquiry(selectedEnquiry.id)}
                  className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
                >
                  Convert to Application
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
