import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, LogIn, UserPlus, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface PrivateRouteProps {
  sectionTitle: string;
  description?: string;
  children: React.ReactNode;
}

export const PrivateRoute: React.FC<PrivateRouteProps> = ({
  sectionTitle,
  description,
  children,
}) => {
  const { authReady, firebaseUser } = useApp();

  if (!authReady) {
    return (
      <div className="py-20 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-6 h-6 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-xl mx-auto my-8 sm:my-12 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center">
        <div className="w-12 h-12 rounded-xl bg-[#EFF6FF] text-[#2563EB] border border-blue-100 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <p className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 mb-1">
          Authentication Required
        </p>
        <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
          Sign in to access {sectionTitle}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed max-w-md mx-auto">
          {description ||
            'Private patient personal details, medical history, medical reports, prescriptions, billing invoices, and insurance records are protected and never exposed to unauthenticated visitors.'}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Create Account
          </Link>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Protected by Firebase Authentication &amp; Firestore Rules
          </span>
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-[#2563EB] hover:text-[#1D4ED8] font-medium whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Public Demo Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
