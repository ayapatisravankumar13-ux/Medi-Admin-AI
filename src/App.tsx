import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppLayout } from './components/layout/AppLayout';
import { PrivateRoute } from './components/auth/PrivateRoute';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { PatientLoginPage } from './pages/PatientLoginPage';
import { PatientSignupPage } from './pages/PatientSignupPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { MedicalReportsPage } from './pages/MedicalReportsPage';
import { AssistantPage } from './pages/AssistantPage';
import { RemindersPage } from './pages/RemindersPage';
import { InsurancePage } from './pages/InsurancePage';
import { BillingPage } from './pages/BillingPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { HealthcareMediaPage } from './pages/HealthcareMediaPage';

const AppGate: React.FC = () => {
  const { authReady, firebaseUser, profile, activePortal } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F8FC] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-7 h-7 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-600">Initializing Medi Admin AI...</p>
        </div>
      </div>
    );
  }

  // Strict Patient Role Isolation: patient accounts can ONLY access /patient/*
  if (firebaseUser && profile?.role === 'patient') {
    return (
      <Routes>
        <Route path="/patient/*" element={<PatientPortalPage />} />
        <Route path="/patient" element={<PatientPortalPage />} />
        <Route path="*" element={<Navigate to="/patient" replace />} />
      </Routes>
    );
  }

  // Staff / Admin previewing Patient Portal
  if (firebaseUser && activePortal === 'patient') {
    return (
      <Routes>
        <Route path="/patient/*" element={<PatientPortalPage />} />
        <Route path="/patient" element={<PatientPortalPage />} />
        <Route path="*" element={<Navigate to="/patient" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {/* Authentication Routes */}
      <Route
        path="/login"
        element={firebaseUser ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/admin-login"
        element={firebaseUser ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/register"
        element={firebaseUser ? <Navigate to="/" replace /> : <RegisterPage />}
      />

      {/* Patient Self-Service Auth & Portal Routes */}
      <Route
        path="/patient-login"
        element={firebaseUser ? <Navigate to="/patient" replace /> : <PatientLoginPage />}
      />
      <Route
        path="/patient-signup"
        element={firebaseUser ? <Navigate to="/patient" replace /> : <PatientSignupPage />}
      />
      <Route
        path="/patient"
        element={
          firebaseUser ? <PatientPortalPage /> : <Navigate to="/patient-login" replace />
        }
      />
      <Route
        path="/patient/*"
        element={
          firebaseUser ? <PatientPortalPage /> : <Navigate to="/patient-login" replace />
        }
      />

      {/* Main Healthcare Application Shell: "/" is always the default landing Dashboard */}
      <Route
        path="*"
        element={
          <AppLayout>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/intelligent-healthcare" element={<HealthcareMediaPage />} />

              <Route
                path="/doctors"
                element={
                  <PrivateRoute
                    sectionTitle="Doctors Directory"
                    description="Sign in to view physician contact details, schedules, and availability controls."
                  >
                    <DoctorsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/appointments"
                element={
                  <PrivateRoute
                    sectionTitle="Appointments"
                    description="Sign in to view, book, or update patient appointment schedules."
                  >
                    <AppointmentsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/patients"
                element={
                  <PrivateRoute
                    sectionTitle="Patient Records & Medical History"
                    description="Authentication is required before viewing personal details, registering or editing patients, or accessing medical history and prescriptions."
                  >
                    <PatientsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/medical-reports"
                element={
                  <PrivateRoute
                    sectionTitle="Medical Reports & Prescriptions"
                    description="Sign in to view or manage protected diagnostic reports, lab panels, and patient prescriptions."
                  >
                    <MedicalReportsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/billing"
                element={
                  <PrivateRoute
                    sectionTitle="Billing & Invoices"
                    description="Sign in to access patient billing records, balances, and payment inquiries."
                  >
                    <BillingPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/insurance"
                element={
                  <PrivateRoute
                    sectionTitle="Insurance Management"
                    description="Sign in to access protected patient insurance policy numbers, expiry tracking, and verification records."
                  >
                    <InsurancePage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <PrivateRoute
                    sectionTitle="AI Administrative Assistant"
                    description="Sign in to interact with the AI administrative assistant using authorized hospital records."
                  >
                    <AssistantPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/reminders"
                element={
                  <PrivateRoute
                    sectionTitle="Patient Reminders"
                    description="Sign in to manage appointment reminder queues."
                  >
                    <RemindersPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/documents"
                element={
                  <PrivateRoute
                    sectionTitle="Documents"
                    description="Sign in to view or upload patient and administrative documents."
                  >
                    <DocumentsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <PrivateRoute
                    sectionTitle="Reports & Analytics"
                    description="Sign in to generate operational analytics and CSV exports from live hospital records."
                  >
                    <ReportsPage />
                  </PrivateRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <PrivateRoute
                    sectionTitle="Settings & Security"
                    description="Sign in to manage workspace security settings, roles, and audit logs."
                  >
                    <SettingsPage />
                  </PrivateRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        }
      />
    </Routes>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <AppGate />
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
};
