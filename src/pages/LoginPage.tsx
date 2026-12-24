import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  CalendarCheck2,
  FileCheck2,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DOCTOR_AVATARS } from '../services/dataService';
import { ToastContainer, inputClass, labelClass } from '../components/ui/Primitives';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, loginWithEmail, toasts, dismissToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }
    setSigningIn(true);
    try {
      await loginWithEmail(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in right now.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await loginWithGoogle('admin');
      navigate('/', { replace: true });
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

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB] flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-lg text-white tracking-tight">
              Medi Admin AI
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Demo Dashboard
          </Link>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-medium text-sky-300 mb-3 tracking-wide">
            Hospital Administration Console
          </p>
          <h1 className="font-display text-3xl xl:text-4xl font-bold text-white leading-tight tracking-tight mb-4">
            Coordinated hospital administration with human oversight.
          </h1>
          <p className="text-sm text-slate-200 leading-relaxed mb-8">
            Sign in to securely access private patient personal details, medical history, diagnostic
            reports, prescriptions, billing invoices, and insurance verification workflows.
          </p>
          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/15">
            <div>
              <CalendarCheck2 className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Conflict-Free Scheduling</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Live doctor slot validation</p>
            </div>
            <div>
              <FileCheck2 className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Medical Records &amp; Billing</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Reports, Rx &amp; insurance</p>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Protected Patient Access</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Authenticated staff only</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-5 flex flex-col justify-center items-center px-6 py-10 bg-[#0F2442]/5">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-7 sm:p-8">
          <div className="flex lg:hidden items-center justify-between gap-2.5 mb-6">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#0B1F3A] flex items-center justify-center">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <span className="font-display font-bold text-base text-slate-900">Medi Admin AI</span>
            </Link>
            <Link to="/" className="text-xs font-medium text-[#2563EB] hover:underline">
              Demo Dashboard
            </Link>
          </div>

          <p className="text-xs font-medium text-[#0B1F3A] mb-1">Authorized Healthcare Access</p>
          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Sign in to workspace
          </h2>
          <p className="text-xs text-slate-500 mt-1.5 mb-6">
            Authenticate to view and manage private patient records, medical reports, billing, and
            insurance.
          </p>

          {errorMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label htmlFor="login-email" className={labelClass}>
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputClass} pl-9`}
                  placeholder="staff@meridianmed.org"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pl-9 pr-9`}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Sign In with Email'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[11px] font-medium text-slate-400 uppercase">Or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <button
            type="button"
            disabled={signingIn}
            onClick={handleGoogleLogin}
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
            <span>Continue with Google</span>
          </button>

          <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col gap-2">
            <Link
              to="/register"
              className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#EFF6FF] hover:bg-blue-100/70 text-[#1E3A8A] text-xs font-medium transition-colors"
            >
              <span>New staff or clinician? Create an account</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <Link
              to="/patient-login"
              className="w-full inline-flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
            >
              <span>Patient self-service portal login</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
