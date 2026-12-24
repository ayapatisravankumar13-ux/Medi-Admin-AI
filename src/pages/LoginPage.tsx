import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ShieldCheck, CalendarCheck2, FileCheck2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DOCTOR_AVATARS } from '../services/dataService';
import { ToastContainer } from '../components/ui/Primitives';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, toasts, dismissToast } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle('admin');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left Architectural Navy Hero */}
      <div className="hidden lg:flex lg:col-span-7 relative bg-[#0B1F3A] overflow-hidden flex-col justify-between p-10">
        <img
          src={DOCTOR_AVATARS.hero}
          alt="Modern sunlit hospital administration atrium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08172C] via-[#0B1F3A]/65 to-[#0B1F3A]/35" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#2563EB] flex items-center justify-center">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-lg text-white tracking-tight">
            Medi Admin AI
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-medium text-sky-300 mb-3 tracking-wide">
            Hospital Administration Console
          </p>
          <h1 className="font-display text-3xl xl:text-4xl font-bold text-white leading-tight tracking-tight mb-4">
            Coordinated hospital administration with human oversight.
          </h1>
          <p className="text-sm text-slate-200 leading-relaxed mb-8">
            Streamline patient intake, conflict-free physician scheduling, appointment reminders,
            insurance verification, billing inquiries, and AI-assisted documentation inside a single
            enterprise workspace.
          </p>
          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
            <div>
              <CalendarCheck2 className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Conflict-Free Scheduling</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Live doctor slot validation</p>
            </div>
            <div>
              <FileCheck2 className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Insurance &amp; Billing</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Expiry and inquiry tracking</p>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Human Supervision</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Approval before every action</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Staff Sign-In Column */}
      <div className="lg:col-span-5 flex flex-col justify-center items-center px-6 py-12 bg-[#0F2442]/5">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex lg:hidden items-center gap-2.5 mb-8">
            <div className="w-8 h-8 rounded-lg bg-[#0B1F3A] flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-bold text-base text-slate-900">Medi Admin AI</span>
          </div>

          <p className="text-xs font-medium text-[#0B1F3A] mb-1">Authorized Personnel Only</p>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Admin &amp; staff sign in
          </h2>
          <p className="text-sm text-slate-500 mt-1.5 mb-8">
            Access scheduling controls, patient records, insurance workflows, billing, and analytics.
          </p>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-[#0B1F3A] hover:bg-[#142D4F] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.3-.98 2.4-2.1 3.14v2.6h3.38c1.98-1.82 3.12-4.5 3.12-7.68 0-.6-.05-1.18-.15-1.74z"
              />
              <path
                fill="#E2E8F0"
                d="M12.17 22c2.83 0 5.2-.94 6.94-2.53l-3.38-2.6c-.94.63-2.14 1-3.56 1-2.74 0-5.06-1.85-5.89-4.34H2.79v2.68C4.52 19.65 8.07 22 12.17 22z"
              />
              <path
                fill="#CBD5E1"
                d="M6.28 13.53a6.03 6.03 0 0 1 0-3.86V7H2.79a9.99 9.99 0 0 0 0 9.21l3.49-2.68z"
              />
              <path
                fill="#93C5FD"
                d="M12.17 6.13c1.54 0 2.92.53 4.01 1.57l3-3C17.36 3.01 14.99 2 12.17 2 8.07 2 4.52 4.35 2.79 7.79l3.49 2.68c.83-2.49 3.15-4.34 5.89-4.34z"
              />
            </svg>
            <span>{signingIn ? 'Signing in...' : 'Continue as Admin / Staff'}</span>
          </button>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col gap-2.5">
            <Link
              to="/patient-login"
              className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#EFF6FF] hover:bg-blue-100/70 text-[#1E3A8A] text-xs font-medium transition-colors"
            >
              <span>Existing patient? Patient Login</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <Link
              to="/patient-signup"
              className="w-full inline-flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
            >
              <span>New patient? Create an account</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
              All administrative actions and AI approvals are recorded in the activity audit log.
              Patient accounts cannot access this staff console.
            </p>
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
