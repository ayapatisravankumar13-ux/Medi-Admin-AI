import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarDays,
  FileHeart,
  Bot,
  BellRing,
  ShieldCheck,
  ReceiptText,
  FolderOpen,
  BarChart3,
  Settings,
  LogIn,
  LogOut,
  UserPlus,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  Activity,
  HeartPulse,
  Lock,
  Box,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AvatarWithFallback, ToastContainer } from '../ui/Primitives';

const PRIMARY_NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true, isPrivate: false },
  { to: '/intelligent-healthcare', label: '3D & Video Lab', icon: Box, isPrivate: false },
  { to: '/doctors', label: 'Doctors', icon: Stethoscope, isPrivate: true },
  { to: '/appointments', label: 'Appointments', icon: CalendarDays, isPrivate: true },
  { to: '/patients', label: 'Patients', icon: Users, isPrivate: true },
  { to: '/medical-reports', label: 'Medical Reports', icon: FileHeart, isPrivate: true },
  { to: '/billing', label: 'Billing', icon: ReceiptText, isPrivate: true },
  { to: '/insurance', label: 'Insurance', icon: ShieldCheck, isPrivate: true },
];

const OPERATIONS_NAV_ITEMS = [
  { to: '/assistant', label: 'AI Assistant', icon: Bot, isPrivate: true },
  { to: '/reminders', label: 'Reminders', icon: BellRing, isPrivate: true },
  { to: '/documents', label: 'Documents', icon: FolderOpen, isPrivate: true },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3, isPrivate: true },
  { to: '/settings', label: 'Settings', icon: Settings, isPrivate: true },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/intelligent-healthcare': 'Intelligent Healthcare 3D & Video',
  '/doctors': 'Doctors',
  '/appointments': 'Appointments',
  '/patients': 'Patients',
  '/medical-reports': 'Medical Reports & Prescriptions',
  '/billing': 'Billing',
  '/insurance': 'Insurance',
  '/assistant': 'AI Assistant',
  '/reminders': 'Reminders',
  '/documents': 'Documents',
  '/reports': 'Reports & Analytics',
  '/settings': 'Settings & Security',
};

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    firebaseUser,
    profile,
    logout,
    globalSearch,
    setGlobalSearch,
    patients,
    doctors,
    appointments,
    invoices,
    notifications,
    toasts,
    dismissToast,
    setActivePortal,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Dashboard';

  const formattedDate = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const searchResults = useMemo(() => {
    if (!firebaseUser) return [];
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; meta: string; route: string }[] = [];

    patients
      .filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.patientId.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((p) =>
        results.push({ label: p.fullName, meta: `Patient · ${p.patientId}`, route: '/patients' })
      );

    doctors
      .filter(
        (d) =>
          d.fullName.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q) ||
          d.doctorId.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((d) =>
        results.push({ label: d.fullName, meta: `Doctor · ${d.specialization}`, route: '/doctors' })
      );

    appointments
      .filter(
        (a) =>
          a.patientName.toLowerCase().includes(q) ||
          a.doctorName.toLowerCase().includes(q) ||
          a.appointmentId.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((a) =>
        results.push({
          label: `${a.patientName} — ${a.doctorName}`,
          meta: `Appointment · ${a.date} ${a.time}`,
          route: '/appointments',
        })
      );

    invoices
      .filter(
        (i) =>
          i.invoiceId.toLowerCase().includes(q) || i.patientName.toLowerCase().includes(q)
      )
      .slice(0, 2)
      .forEach((i) =>
        results.push({ label: `${i.invoiceId} · ${i.patientName}`, meta: `Invoice · ${i.status}`, route: '/billing' })
      );

    return results.slice(0, 8);
  }, [firebaseUser, globalSearch, patients, doctors, appointments, invoices]);

  const handleLogout = async () => {
    setProfileOpen(false);
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const renderNavLink = ({
    to,
    label,
    icon: Icon,
    end,
    isPrivate,
  }: {
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    end?: boolean;
    isPrivate: boolean;
  }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={() => setMobileOpen(false)}
      className={({ isActive }) =>
        `flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-[#142D4F] text-white'
            : 'text-slate-300 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      <span className="flex items-center gap-3 min-w-0">
        <Icon className="w-4 h-4 shrink-0 opacity-90" />
        <span className="truncate">{label}</span>
      </span>
      {isPrivate && !firebaseUser && (
        <Lock className="w-3 h-3 text-slate-400 shrink-0" aria-label="Authentication required" />
      )}
    </NavLink>
  );

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-slate-200 select-none">
      {/* Brand mark */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center shrink-0">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-[15px] tracking-tight text-white whitespace-nowrap truncate">
            Medi Admin AI
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded-md text-slate-300 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll py-4 px-3 space-y-4">
        <div className="space-y-0.5">{PRIMARY_NAV_ITEMS.map(renderNavLink)}</div>

        <div className="pt-3 border-t border-white/10">
          <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Operations
          </p>
          <div className="space-y-0.5">{OPERATIONS_NAV_ITEMS.map(renderNavLink)}</div>
        </div>
      </nav>

      {/* Bottom auth action */}
      <div className="p-3 border-t border-white/10 shrink-0 space-y-1">
        {firebaseUser ? (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-slate-300 hover:bg-white/5 hover:text-white transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        ) : (
          <>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Login</span>
            </Link>
            <Link
              to="/register"
              onClick={() => setMobileOpen(false)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-slate-300 hover:bg-white/5 hover:text-white transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Register</span>
            </Link>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F8FC]">
      {/* Desktop Navy Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 whitespace-nowrap truncate">
              {pageTitle}
            </h1>
            {!firebaseUser && location.pathname === '/' && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 rounded whitespace-nowrap">
                DEMO DATA
              </span>
            )}
          </div>

          {/* Center Global Search (Authenticated only) */}
          {firebaseUser ? (
            <div ref={searchWrapRef} className="hidden md:block relative flex-1 max-w-md mx-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search patients, doctors, appointments, invoices..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FC] border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/15 transition-colors"
              />
              {searchFocused && globalSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
                  {searchResults.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-slate-500">
                      No matching records for &ldquo;{globalSearch.trim()}&rdquo;
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {searchResults.map((res, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            navigate(res.route);
                            setSearchFocused(false);
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-blue-50/60 transition-colors"
                        >
                          <p className="text-xs font-medium text-slate-900 truncate">{res.label}</p>
                          <p className="text-[11px] text-slate-500 truncate">{res.meta}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Public overview mode · Private patient data requires login</span>
            </div>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden xl:inline text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
              {formattedDate}
            </span>

            {firebaseUser ? (
              <>
                {/* Notifications */}
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((o) => !o);
                      setProfileOpen(false);
                    }}
                    aria-label="Open notifications"
                    className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <Bell className="w-4 h-4" />
                    {notifications.length > 0 && (
                      <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#2563EB] text-white text-[9px] font-mono font-semibold flex items-center justify-center">
                        {notifications.length}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
                      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900">Administrative Alerts</span>
                        <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {notifications.length} open
                        </span>
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-6 text-xs text-slate-500 text-center">
                            No pending alerts right now.
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                navigate(n.route);
                                setNotifOpen(false);
                              }}
                              className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                            >
                              <p
                                className={`text-xs font-medium ${
                                  n.severity === 'danger'
                                    ? 'text-red-700'
                                    : n.severity === 'warning'
                                    ? 'text-amber-700'
                                    : 'text-slate-900'
                                }`}
                              >
                                {n.title}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">{n.description}</p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Dropdown */}
                <div ref={profileRef} className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen((o) => !o);
                      setNotifOpen(false);
                    }}
                    className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <AvatarWithFallback
                      src={profile?.photoURL}
                      name={profile?.displayName || 'Admin'}
                      sizeClass="w-8 h-8 text-[11px]"
                    />
                    <div className="hidden sm:block text-left leading-tight">
                      <p className="text-xs font-semibold text-slate-900 max-w-[130px] truncate">
                        {profile?.displayName || 'Staff Member'}
                      </p>
                      <p className="text-[11px] text-slate-500 capitalize">
                        {profile?.role || 'staff'}
                      </p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                  </button>
                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
                      <div className="px-4 py-3 border-b border-slate-100">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {profile?.displayName}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{profile?.email}</p>
                      </div>
                      <div className="p-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActivePortal('patient');
                            navigate('/patient');
                            setProfileOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-medium text-[#0284C7] hover:bg-sky-50 rounded-lg flex items-center gap-2"
                        >
                          <HeartPulse className="w-3.5 h-3.5" />
                          Patient Portal
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigate('/settings');
                            setProfileOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-2"
                        >
                          <Settings className="w-3.5 h-3.5 text-slate-500" />
                          Settings &amp; Security
                        </button>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full text-left px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg flex items-center gap-2"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Logout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Register
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
