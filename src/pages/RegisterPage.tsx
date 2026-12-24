import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ShieldCheck,
  UserCheck,
  FileText,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DOCTOR_AVATARS } from '../services/dataService';
import { ToastContainer, inputClass, labelClass } from '../components/ui/Primitives';

export const RegisterPage: React.FC = () => {
  const { signupWithEmail, loginWithGoogle, toasts, dismissToast } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Patient Administration');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signupWithEmail({ fullName, email, password, department });
      navigate('/', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register account right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await loginWithGoogle('admin');
      navigate('/', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left Architectural Navy Hero */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[#0B1F3A] overflow-hidden flex-col justify-between p-10">
        <img
          src={DOCTOR_AVATARS.hero}
          alt="Modern sunlit hospital administration atrium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08172C] via-[#0B1F3A]/70 to-[#0B1F3A]/40" />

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

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-medium text-sky-300 mb-3 tracking-wide">
            Create Authorized Account
          </p>
          <h1 className="font-display text-3xl xl:text-4xl font-bold text-white leading-tight tracking-tight mb-4">
            Register your healthcare administration workspace.
          </h1>
          <p className="text-sm text-slate-200 leading-relaxed mb-8">
            Set up an authenticated account with Firebase Security Rules protecting every patient
            profile, medical report, prescription, billing invoice, and insurance record.
          </p>
          <div className="grid grid-cols-3 gap-5 pt-6 border-t border-white/15">
            <div>
              <UserCheck className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Isolated Workspace</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Private owner-scoped records</p>
            </div>
            <div>
              <FileText className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Full Patient Suite</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Reports, Rx &amp; billing</p>
            </div>
            <div>
              <ShieldCheck className="w-4 h-4 text-sky-300 mb-2" />
              <p className="text-xs font-semibold text-white">Verified Auth</p>
              <p className="text-[11px] text-slate-300 mt-0.5">Email &amp; Google sign-in</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Registration Column */}
      <div className="lg:col-span-6 flex flex-col justify-center items-center px-6 py-10 bg-[#0F2442]/5">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-7 sm:p-8">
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

          <h2 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Create an account
          </h2>
          <p className="text-xs text-slate-500 mt-1.5 mb-6">
            Register with Email and Password to unlock private patient records and administration.
          </p>

          {errorMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label htmlFor="reg-name" className={labelClass}>
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`${inputClass} pl-9`}
                  placeholder="Dr. Jordan Ellis"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-dept" className={labelClass}>
                Department
              </label>
              <select
                id="reg-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={inputClass}
              >
                <option value="Patient Administration">Patient Administration</option>
                <option value="Cardiology">Cardiology</option>
                <option value="Neurology">Neurology</option>
                <option value="Pediatrics">Pediatrics</option>
                <option value="Orthopedics">Orthopedics</option>
                <option value="Billing & Insurance">Billing &amp; Insurance</option>
              </select>
            </div>

            <div>
              <label htmlFor="reg-email" className={labelClass}>
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputClass} pl-9`}
                  placeholder="name@meridianmed.org"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pl-9 pr-9`}
                    placeholder="Min 6 characters"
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

              <div>
                <label htmlFor="reg-confirm" className={labelClass}>
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Repeat password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60 mt-1"
            >
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[11px] font-medium text-slate-400 uppercase">Or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignup}
            className="w-full flex items-center justify-center gap-3 px-4 py-2.5 bg-[#0B1F3A] hover:bg-[#142D4F] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
          >
            <span>Continue with Google</span>
          </button>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col gap-2">
            <Link
              to="/login"
              className="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#EFF6FF] hover:bg-blue-100/70 text-[#1E3A8A] text-xs font-medium transition-colors"
            >
              <span>Already have an account? Sign In</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            <Link
              to="/patient-signup"
              className="w-full inline-flex items-center justify-between px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors"
            >
              <span>Looking for the Patient Portal? Patient Sign Up</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        </div>
      </div>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
