import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  UserPlus,
  ArrowRight,
  CalendarPlus,
  ShieldCheck,
  Clock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ToastContainer, inputClass, labelClass } from '../components/ui/Primitives';
import { PATTERNS, FIELD_LIMITS } from '../types/models';

export const PatientSignupPage: React.FC = () => {
  const { signupPatientWithEmail, loginWithGoogle, toasts, dismissToast } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    insuranceProvider: '',
    policyNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < FIELD_LIMITS.NAME_MIN) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!PATTERNS.EMAIL.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.phone.trim().length < FIELD_LIMITS.PHONE_MIN) {
      next.phone = 'Please enter a valid phone number.';
    }
    if (!PATTERNS.DATE.test(form.dateOfBirth)) {
      next.dateOfBirth = 'Please select your date of birth.';
    }
    if (form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await signupPatientWithEmail({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth,
        insuranceProvider: form.insuranceProvider,
        policyNumber: form.policyNumber,
      });
      navigate('/patient', { replace: true });
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to create your account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignup = async () => {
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
      {/* Light Patient Header */}
      <header className="h-16 bg-white border-b border-sky-100 px-6 flex items-center justify-between gap-4">
        <Link to="/patient-login" className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0EA5E9] flex items-center justify-center shrink-0">
            <HeartPulse className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-[15px] text-slate-900 whitespace-nowrap truncate">
            Medi Admin AI · Patient Portal
          </span>
        </Link>
        <div className="flex items-center gap-4 shrink-0">
          <Link
            to="/"
            className="text-xs font-medium text-slate-600 hover:text-[#0B1F3A] whitespace-nowrap"
          >
            Dashboard
          </Link>
          <Link
            to="/patient-login"
            className="text-xs font-medium text-[#0284C7] hover:text-[#0369A1] whitespace-nowrap"
          >
            Existing Patient Login
          </Link>
          <Link
            to="/login"
            className="hidden sm:inline text-xs font-medium text-slate-500 hover:text-[#0B1F3A] whitespace-nowrap"
          >
            Staff Login
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-5xl grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Benefits Column */}
          <div className="lg:col-span-5 lg:pt-6 space-y-6">
            <div>
              <p className="text-xs font-medium text-[#0284C7] mb-2">New Patient Registration</p>
              <h1 className="font-display text-3xl font-bold text-slate-900 leading-tight tracking-tight">
                Create your patient account.
              </h1>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Register once to book outpatient appointments online, check real-time doctor
                availability, and manage your upcoming visits securely.
              </p>
            </div>

            <div className="space-y-3">
              <div className="bg-white border border-sky-100 rounded-xl p-4 flex items-start gap-3">
                <CalendarPlus className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xs font-semibold text-slate-900">Book Online 24/7</h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Pick a specialist and reserve an open 30-minute time slot instantly.
                  </p>
                </div>
              </div>
              <div className="bg-white border border-sky-100 rounded-xl p-4 flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xs font-semibold text-slate-900">Track &amp; Cancel Visits</h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    View upcoming appointment requests and cancel anytime if plans change.
                  </p>
                </div>
              </div>
              <div className="bg-white border border-sky-100 rounded-xl p-4 flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-xs font-semibold text-slate-900">Private Patient Access</h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Patient accounts are isolated and can never view other patients&apos; records or
                    staff tools.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Registration Card */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-sky-100 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0284C7] flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                    Patient Sign Up
                  </h2>
                  <p className="text-xs text-slate-500">
                    Already registered?{' '}
                    <Link to="/patient-login" className="text-[#0284C7] font-medium hover:underline">
                      Sign in here
                    </Link>
                  </p>
                </div>
              </div>

              {formError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Full Name</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                      placeholder="Your full legal name"
                      className={inputClass}
                    />
                    {errors.fullName && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.fullName}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Email Address</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                    {errors.email && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.email}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                      className={inputClass}
                    />
                    {errors.phone && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.phone}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Date of Birth</label>
                    <input
                      type="date"
                      required
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                      className={inputClass}
                    />
                    {errors.dateOfBirth && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.dateOfBirth}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="At least 6 characters"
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
                    {errors.password && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.password}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Confirm Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                      className={inputClass}
                    />
                    {errors.confirmPassword && (
                      <p className="text-[11px] text-red-600 mt-1">{errors.confirmPassword}</p>
                    )}
                  </div>
                  <div>
                    <label className={labelClass}>Insurance Provider (optional)</label>
                    <input
                      type="text"
                      value={form.insuranceProvider}
                      onChange={(e) => setForm({ ...form, insuranceProvider: e.target.value })}
                      placeholder="e.g., Aetna Health"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Policy Number (optional)</label>
                    <input
                      type="text"
                      value={form.policyNumber}
                      onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                      placeholder="Optional policy ID"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Creating Account...' : 'Create Patient Account'}
                </button>
              </form>

              <div className="relative flex items-center gap-3 py-1">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[11px] text-slate-400 uppercase tracking-wide">or</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <button
                type="button"
                disabled={submitting || googleLoading}
                onClick={handleGoogleSignup}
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
                <span>{googleLoading ? 'Connecting...' : 'Sign up with Google'}</span>
              </button>

              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <Link
                  to="/patient-login"
                  className="inline-flex items-center gap-1.5 font-medium text-[#0284C7] hover:text-[#0369A1]"
                >
                  <span>Already have an account? Patient Login</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link to="/admin-login" className="text-slate-500 hover:text-[#0B1F3A]">
                  Staff / Admin Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
