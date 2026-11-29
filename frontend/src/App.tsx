// Application router — Day 3

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { SchoolProvider } from "./contexts/SchoolContext";
import { ToastProvider } from "./components/ui/Toast";
import { ProtectedRoute } from "./components/routing/ProtectedRoute";
import { AppLayout } from "./components/layout/AppLayout";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { Forbidden } from "./pages/Forbidden";
import { ProfilePage } from "./pages/ProfilePage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { AdmissionsPage } from "./pages/admissions/AdmissionsPage";
import { SchoolSettingsPage } from "./pages/settings/SchoolSettingsPage";
import "./styles/index.css";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SchoolProvider>
            <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/403" element={<Forbidden />} />

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/profile" element={<ProfilePage />} />

                {/* Admissions Module */}
                <Route element={<ProtectedRoute requiredPermission="admissions.view" />}>
                  <Route path="/admissions" element={<AdmissionsPage />} />
                  <Route path="/admissions/*" element={<AdmissionsPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="students.view" />}>
                  <Route path="/students" element={<PlaceholderPage />} />
                  <Route path="/students/*" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="academics.view" />}>
                  <Route path="/academics" element={<PlaceholderPage />} />
                  <Route path="/academics/*" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="attendance.view" />}>
                  <Route path="/attendance" element={<PlaceholderPage />} />
                  <Route path="/attendance/*" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="exams.view" />}>
                  <Route path="/exams" element={<PlaceholderPage />} />
                  <Route path="/examinations" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="fees.view" />}>
                  <Route path="/fees" element={<PlaceholderPage />} />
                  <Route path="/fees/*" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="staff.view" />}>
                  <Route path="/staff" element={<PlaceholderPage />} />
                  <Route path="/payroll" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="transport.view" />}>
                  <Route path="/transport" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="library.view" />}>
                  <Route path="/library" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="communication.view" />}>
                  <Route path="/communication" element={<PlaceholderPage />} />
                  <Route path="/communication/*" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="reports.view" />}>
                  <Route path="/reports" element={<PlaceholderPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="settings.view" />}>
                  <Route path="/settings" element={<SchoolSettingsPage />} />
                  <Route path="/settings/*" element={<SchoolSettingsPage />} />
                </Route>

                <Route element={<ProtectedRoute requiredPermission="users.manage" />}>
                  <Route path="/users" element={<PlaceholderPage />} />
                </Route>
              </Route>
            </Route>

            {/* Catch-all redirect to Dashboard */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SchoolProvider>
      </AuthProvider>
    </ToastProvider>
    </BrowserRouter>
  );
}
