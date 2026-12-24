import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { PatientLoginPage } from './pages/PatientLoginPage';
import { PatientSignupPage } from './pages/PatientSignupPage';
import { PatientPortalPage } from './pages/PatientPortalPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { DoctorsPage } from './pages/DoctorsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { AssistantPage } from './pages/AssistantPage';
import { RemindersPage } from './pages/RemindersPage';
import { InsurancePage } from './pages/InsurancePage';
import { BillingPage } from './pages/BillingPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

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

  // Unauthenticated: Strictly separate Admin & Patient login routes
  if (!firebaseUser) {
    return (
      <Routes>
        <Route path="/admin-login" element={<LoginPage />} />
        <Route path="/patient-login" element={<PatientLoginPage />} />
        <Route path="/patient-signup" element={<PatientSignupPage />} />
        <Route path="/patient/*" element={<Navigate to="/patient-login" replace />} />
        <Route path="*" element={<Navigate to="/admin-login" replace />} />
      </Routes>
    );
  }

  // Strict Patient Role Isolation: patient accounts can ONLY access /patient/*
  if (profile?.role === 'patient') {
    return (
      <Routes>
        <Route path="/patient/*" element={<PatientPortalPage />} />
        <Route path="/patient" element={<PatientPortalPage />} />
        <Route path="*" element={<Navigate to="/patient" replace />} />
      </Routes>
    );
  }

  // Staff / Admin accounts can use Admin Console and preview Patient Portal via /patient
  if (activePortal === 'patient') {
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
      <Route path="/patient" element={<PatientPortalPage />} />
      <Route path="/patient/*" element={<PatientPortalPage />} />
      <Route path="/patient-login" element={<Navigate to="/patient" replace />} />
      <Route path="/patient-signup" element={<Navigate to="/patient" replace />} />
      <Route
        path="*"
        element={
          <AppLayout>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/patients" element={<PatientsPage />} />
              <Route path="/doctors" element={<DoctorsPage />} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/reminders" element={<RemindersPage />} />
              <Route path="/insurance" element={<InsurancePage />} />
              <Route path="/billing" element={<BillingPage />} />
              <Route path="/documents" element={<DocumentsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/admin-login" element={<Navigate to="/" replace />} />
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
}
