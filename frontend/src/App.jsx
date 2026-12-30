import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import AppLayout from "./components/AppLayout";
import { getDashboardPath } from "./utils/rbac";

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import AdminDashboardPage from "./pages/dashboards/AdminDashboardPage";
import FleetManagerDashboardPage from "./pages/dashboards/FleetManagerDashboardPage";
import DispatcherDashboardPage from "./pages/dashboards/DispatcherDashboardPage";
import DriverDashboardPage from "./pages/dashboards/DriverDashboardPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";

import LiveTrackingPage from "./pages/LiveTrackingPage";
import FleetPage from "./pages/FleetPage";
import ShipmentsPage from "./pages/ShipmentsPage";
import RouteOptimizationPage from "./pages/RouteOptimizationPage";
import MaintenancePage from "./pages/MaintenancePage";
import DriversPage from "./pages/DriversPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import IntelligencePage from "./pages/IntelligencePage";
import ReportsPage from "./pages/ReportsPage";
import NotificationsPage from "./pages/NotificationsPage";
import UsersPage from "./pages/UsersPage";
import SettingsPage from "./pages/SettingsPage";

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7FC] text-lavender-800 font-bold text-sm">
        Loading FleetFlow Workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <UnauthorizedPage requiredRoles={roles} />;
  }
  return children;
}

function RoleDashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardPath(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<RoleDashboardRedirect />} />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute roles={["Administrator"]}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fleet-manager/dashboard"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager"]}>
                    <FleetManagerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dispatcher/dashboard"
                element={
                  <ProtectedRoute roles={["Administrator", "Dispatcher"]}>
                    <DispatcherDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/driver/dashboard"
                element={
                  <ProtectedRoute roles={["Driver"]}>
                    <DriverDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="/tracking" element={<LiveTrackingPage />} />
              <Route path="/fleet" element={<FleetPage />} />
              <Route
                path="/shipments"
                element={
                  <ProtectedRoute roles={["Administrator", "Dispatcher", "Driver"]}>
                    <ShipmentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/routes"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager", "Dispatcher"]}>
                    <RouteOptimizationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/maintenance"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager"]}>
                    <MaintenancePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/drivers"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager", "Dispatcher"]}>
                    <DriversPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager", "Dispatcher"]}>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/intelligence"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager", "Dispatcher"]}>
                    <IntelligencePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute roles={["Administrator", "Fleet Manager"]}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route
                path="/users"
                element={
                  <ProtectedRoute roles={["Administrator"]}>
                    <UsersPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
