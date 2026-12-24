import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  CalendarPlus,
  Clock,
  ShieldCheck,
  ArrowRight,
  Stethoscope,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PatientLoginPage: React.FC = () => {
  const { loginWithGoogle } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  const handlePatientLogin = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle('patient');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F7FF] flex flex-col">
      {/* Calm Light Patient Header */}
      <header className="h-16 bg-white border-b border-sky-100 px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0EA5E9] flex items-center justify-center">
            <HeartPulse className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-[15px] text-slate-900 whitespace-nowrap">
            Medi Admin AI · Patient Portal
          </span>
        </div>
        <Link
          to="/admin-login"
          className="text-xs font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors whitespace-nowrap"
        >
          Staff / Admin Login
        </Link>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-5xl grid md:grid-cols-12 gap-8 items-center">
          {/* Left Patient Welcome */}
          <div className="md:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#0284C7] mb-2">
                Online Appointment Self-Service
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight tracking-tight">
                Book your next visit in minutes.
              </h1>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed max-w-lg">
                Sign in to your personal patient portal to view available physicians, reserve open
                time slots, track appointment confirmations, and keep your contact details up to date.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 max-w-lg">
              <div className="bg-white border border-sky-100 rounded-xl p-4">
                <Stethoscope className="w-4 h-4 text-[#0EA5E9] mb-2" />
                <h2 className="text-xs font-semibold text-slate-900">Browse Specialists</h2>
                <p className="text-[11px] text-slate-500 mt-1">
                  Filter physicians by specialty and view clinic hours.
                </p>
              </div>
              <div className="bg-white border border-sky-100 rounded-xl p-4">
                <CalendarPlus className="w-4 h-4 text-[#0EA5E9] mb-2" />
                <h2 className="text-xs font-semibold text-slate-900">Instant Slot Check</h2>
                <p className="text-[11px] text-slate-500 mt-1">
                  Only open, conflict-free times are available to book.
                </p>
              </div>
              <div className="bg-white border border-sky-100 rounded-xl p-4">
                <Clock className="w-4 h-4 text-[#0EA5E9] mb-2" />
                <h2 className="text-xs font-semibold text-slate-900">Manage Visits</h2>
                <p className="text-[11px] text-slate-500 mt-1">
                  Review upcoming appointments or cancel if plans change.
                </p>
              </div>
              <div className="bg-white border border-sky-100 rounded-xl p-4">
                <ShieldCheck className="w-4 h-4 text-[#0EA5E9] mb-2" />
                <h2 className="text-xs font-semibold text-slate-900">Private &amp; Secure</h2>
                <p className="text-[11px] text-slate-500 mt-1">
                  You only ever see your own appointments and profile.
                </p>
              </div>
            </div>
          </div>

          {/* Right Patient Sign-In Card */}
          <div className="md:col-span-5">
            <div className="bg-white border border-sky-100 rounded-2xl p-8 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center mb-5">
                <HeartPulse className="w-5 h-5" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                Patient sign in
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 mb-7">
                Use your Google account to access your personal appointment portal.
              </p>

              <button
                type="button"
                disabled={signingIn}
                onClick={handlePatientLogin}
                className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FFFFFF"
                    d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.3-.98 2.4-2.1 3.14v2.6h3.38c1.98-1.82 3.12-4.5 3.12-7.68 0-.6-.05-1.18-.15-1.74z"
                  />
                  <path
                    fill="#E0F2FE"
                    d="M12.17 22c2.83 0 5.2-.94 6.94-2.53l-3.38-2.6c-.94.63-2.14 1-3.56 1-2.74 0-5.06-1.85-5.89-4.34H2.79v2.68C4.52 19.65 8.07 22 12.17 22z"
                  />
                  <path
                    fill="#BAE6FD"
                    d="M6.28 13.53a6.03 6.03 0 0 1 0-3.86V7H2.79a9.99 9.99 0 0 0 0 9.21l3.49-2.68z"
                  />
                  <path
                    fill="#FFFFFF"
                    d="M12.17 6.13c1.54 0 2.92.53 4.01 1.57l3-3C17.36 3.01 14.99 2 12.17 2 8.07 2 4.52 4.35 2.79 7.79l3.49 2.68c.83-2.49 3.15-4.34 5.89-4.34z"
                  />
                </svg>
                <span>{signingIn ? 'Signing in...' : 'Continue as Patient'}</span>
              </button>

              <div className="mt-6 pt-5 border-t border-slate-100">
                <Link
                  to="/admin-login"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors"
                >
                  <span>Hospital staff or administrator? Sign in here</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <p className="text-[11px] text-slate-400 mt-3 leading-relaxed">
                  For medical emergencies, please contact local emergency services immediately. This
                  portal handles appointment scheduling only.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
