import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  CalendarPlus,
  Clock,
  ShieldCheck,
  ArrowRight,
  Stethoscope,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ToastContainer, inputClass, labelClass } from '../components/ui/Primitives';

export const PatientLoginPage: React.FC = () => {
  const { loginWithGoogle, loginPatientWithEmail, toasts, dismissToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSigningIn(true);
    try {
      await loginPatientWithEmail(email, password);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle('patient');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F0F7FF] flex flex-col">
      {/* Calm Light Patient Header */}
      <header className="h-16 bg-white border-b border-sky-100 px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0EA5E9] flex items-center justify-center shrink-0">
            <HeartPulse className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-[15px] text-slate-900 whitespace-nowrap truncate">
            Medi Admin AI · Patient Portal
          </span>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <Link
            to="/"
            className="text-xs font-medium text-slate-600 hover:text-[#0B1F3A] whitespace-nowrap"
          >
            Dashboard
          </Link>
          <Link
            to="/patient-signup"
            className="text-xs font-medium text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap"
          >
            New Patient Sign Up
          </Link>
          <Link
            to="/login"
            className="hidden sm:inline text-xs font-medium text-slate-600 hover:text-[#0B1F3A] transition-colors whitespace-nowrap"
          >
            Staff / Admin Login
          </Link>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-5xl grid md:grid-cols-12 gap-8 items-center">
          {/* Left Patient Welcome */}
          <div className="md:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#0284C7] mb-2">
                Existing Patient Sign In
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight tracking-tight">
                Welcome back to your care portal.
              </h1>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed max-w-lg">
                Sign in to view your upcoming appointments, reserve open time slots with Meridian
                General specialists, and keep your contact details up to date.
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

          {/* Right Existing Patient Login Card */}
          <div className="md:col-span-6 lg:col-span-5 lg:col-start-8">
            <div className="bg-white border border-sky-100 rounded-2xl p-7 sm:p-8 shadow-sm space-y-5">
              <div>
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center mb-4">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
                  Patient login
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Sign in with the email and password you registered with, or use Google.
                </p>
              </div>

              {formError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div>
                  <label className={labelClass}>Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={signingIn || googleLoading}
                  className="w-full py-2.5 bg-[#0284C7] hover:bg-[#0369A1] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
                >
                  {signingIn ? 'Signing in...' : 'Sign In as Patient'}
                </button>
              </form>

              <div className="relative flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[11px] text-slate-400 uppercase tracking-wide">or</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <button
                type="button"
                disabled={signingIn || googleLoading}
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.3-.98 2.4-2.1 3.14v2.6h3.38c1.98-1.82 3.12-4.5 3.12-7.68 0-.6-.05-1.18-.15-1.74z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.17 22c2.83 0 5.2-.94 6.94-2.53l-3.38-2.6c-.94.63-2.14 1-3.56 1-2.74 0-5.06-1.85-5.89-4.34H2.79v2.68C4.52 19.65 8.07 22 12.17 22z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M6.28 13.53a6.03 6.03 0 0 1 0-3.86V7H2.79a9.99 9.99 0 0 0 0 9.21l3.49-2.68z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.17 6.13c1.54 0 2.92.53 4.01 1.57l3-3C17.36 3.01 14.99 2 12.17 2 8.07 2 4.52 4.35 2.79 7.79l3.49 2.68c.83-2.49 3.15-4.34 5.89-4.34z"
                  />
                </svg>
                <span>{googleLoading ? 'Connecting...' : 'Continue with Google'}</span>
              </button>

              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <Link
                  to="/patient-signup"
                  className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0369A1] text-xs font-medium transition-colors"
                >
                  <span>New patient? Create an account</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <Link to="/admin-login" className="hover:text-[#0B1F3A] font-medium">
                    Staff / Admin Login
                  </Link>
                  <span>Scheduling portal only</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
