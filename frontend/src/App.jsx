import { BrowserRouter, Routes, Route } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBBoundary";
import { AuthProvider } from "./context/AuthProvider";
import { SocketProvider } from "./context/SocketProvider";
import { ToastProvider } from "./components/ui";
import ProtectedRoute from "./components/ProtectedRoute";
import { PublicLayout, AppLayout, RoleRoute } from "./components/Layout";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import TasksPage from "./pages/TasksPage";
import TaskFormPage from "./pages/TaskFormPage";
import TaskDetailPage from "./pages/TaskDetailPage";
import { AnalyticsPage, SettingsPage, AdminPage, MembersPage, AuditLogsPage, NotFoundPage } from "./pages/MiscPages";

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SocketProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route path="/" element={<TasksPage />} />
                    <Route path="/tasks" element={<TasksPage />} />
                    <Route path="/tasks/new" element={<TaskFormPage />} />
                    <Route path="/tasks/:id" element={<TaskDetailPage />} />
                    <Route path="/analytics" element={<AnalyticsPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/admin" element={<AdminPage />} />
                    <Route element={<RoleRoute role="admin" />}>
                      <Route path="/admin/members" element={<MembersPage />} />
                      <Route path="/admin/audit" element={<AuditLogsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </SocketProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}