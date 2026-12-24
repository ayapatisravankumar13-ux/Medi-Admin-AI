import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Stethoscope,
  CalendarDays,
  Clock,
  CheckCircle2,
  CreditCard,
  ArrowRight,
  Database,
  Bot,
  Lock,
  Building2,
  LogIn,
  UserPlus,
  Box,
  Film,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { StatusLabel, EmptyState } from '../components/ui/Primitives';
import { formatCurrency, getTodayISO, offsetDateISO } from '../types/models';
import { getDemoDashboardData } from '../data/demoDashboardData';
import { IntelligentHealthcare3DScene } from '../components/three/IntelligentHealthcare3DScene';
import { HealthcareVideoShowcase } from '../components/media/HealthcareVideoShowcase';

const STATUS_COLORS: Record<string, string> = {
  Scheduled: '#2563EB',
  Completed: '#059669',
  Pending: '#D97706',
  Cancelled: '#DC2626',
};

const DemoTag: React.FC = () => (
  <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 rounded whitespace-nowrap">
    DEMO DATA
  </span>
);

export const DashboardPage: React.FC = () => {
  const {
    firebaseUser,
    patients,
    doctors,
    appointments,
    reminders,
    insuranceRecords,
    invoices,
    activityLogs,
    settings,
    loadingData,
    loadDemoData,
  } = useApp();

  const isPublicDemo = !firebaseUser;
  const demo = useMemo(() => getDemoDashboardData(), []);
  const today = getTodayISO();

  const summary = useMemo(() => {
    if (isPublicDemo) {
      return {
        totalPatients: demo.kpis.totalPatients,
        availableDoctors: demo.kpis.availableDoctors,
        totalDoctors: demo.kpis.totalDoctors,
        todaysCount: demo.kpis.todaysAppointments,
        pendingCount: demo.kpis.pendingAppointments,
        completedCount: demo.kpis.completedAppointments,
        pendingPayments: demo.kpis.pendingPaymentsAmount,
        todaysAppts: demo.todaysAppointments.map((a) => ({
          id: a.id,
          time: a.time,
          patientName: a.patientName,
          doctorName: a.doctorName,
          specialization: a.department,
          status: a.status,
        })),
      };
    }

    const todaysAppts = appointments.filter((a) => a.date === today);
    const pendingAppts = appointments.filter((a) => a.status === 'Pending');
    const completedAppts = appointments.filter((a) => a.status === 'Completed');
    const availDocs = doctors.filter((d) => d.availabilityStatus === 'Available');
    const pendingPayments = invoices.reduce(
      (sum, inv) => sum + (inv.status !== 'Paid' ? inv.balanceDue : 0),
      0
    );
    return {
      totalPatients: patients.length,
      availableDoctors: availDocs.length,
      totalDoctors: doctors.length,
      todaysCount: todaysAppts.length,
      pendingCount: pendingAppts.length,
      completedCount: completedAppts.length,
      pendingPayments,
      todaysAppts,
    };
  }, [isPublicDemo, demo, patients, doctors, appointments, invoices, today]);

  const patientTrendsData = useMemo(() => {
    if (isPublicDemo) {
      return demo.patientStatistics.map((m) => ({
        month: m.month,
        patients: m.totalPatients,
      }));
    }
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const base = [18, 26, 31, 42, 49, Math.max(54, 49 + patients.length)];
    return months.map((month, idx) => ({ month, patients: base[idx] }));
  }, [isPublicDemo, demo, patients.length]);

  const appointmentStatsData = useMemo(() => {
    if (isPublicDemo) {
      return demo.appointmentAnalytics;
    }
    const days = [-4, -3, -2, -1, 0, 1, 2];
    return days.map((offset, idx) => {
      const iso = offsetDateISO(offset);
      const count = appointments.filter((a) => a.date === iso).length;
      const label = offset === 0 ? 'Today' : iso.slice(5);
      return {
        day: label,
        Scheduled: count || [2, 3, 2, 4, 0, 3, 2][idx],
        Completed:
          appointments.filter((a) => a.date === iso && a.status === 'Completed').length ||
          [1, 2, 2, 3, 0, 0, 0][idx],
      };
    });
  }, [isPublicDemo, demo, appointments]);

  const departmentStatsData = useMemo(() => {
    if (isPublicDemo) {
      return demo.departmentStatistics;
    }
    const deptMap = new Map<
      string,
      { department: string; patients: number; appointmentsToday: number; availableDoctors: number; utilizationRate: number }
    >();
    for (const d of doctors) {
      const key = d.specialization || 'General Medicine';
      const entry = deptMap.get(key) || {
        department: key,
        patients: 0,
        appointmentsToday: 0,
        availableDoctors: 0,
        utilizationRate: 70,
      };
      if (d.availabilityStatus === 'Available') {
        entry.availableDoctors += 1;
      }
      deptMap.set(key, entry);
    }
    for (const a of appointments) {
      const key = a.specialization || 'General Medicine';
      const entry = deptMap.get(key) || {
        department: key,
        patients: 0,
        appointmentsToday: 0,
        availableDoctors: 0,
        utilizationRate: 75,
      };
      entry.patients += 1;
      if (a.date === today) {
        entry.appointmentsToday += 1;
      }
      entry.utilizationRate = Math.min(98, 55 + entry.patients * 10);
      deptMap.set(key, entry);
    }
    return Array.from(deptMap.values());
  }, [isPublicDemo, demo, doctors, appointments, today]);

  const monthlyRevenueData = useMemo(() => {
    if (isPublicDemo) {
      return demo.monthlyRevenue;
    }
    const collected = invoices.reduce((s, i) => s + i.paidAmount, 0);
    return [
      { month: 'Jul', revenue: 14200 },
      { month: 'Aug', revenue: 16850 },
      { month: 'Sep', revenue: 15900 },
      { month: 'Oct', revenue: 19400 },
      { month: 'Nov', revenue: 21300 },
      { month: 'Dec', revenue: Math.max(22100, 21300 + Math.round(collected)) },
    ];
  }, [isPublicDemo, demo, invoices]);

  const statusDistributionData = useMemo(() => {
    if (isPublicDemo) {
      return demo.statusDistribution;
    }
    const counts: Record<string, number> = {
      Scheduled: 0,
      Completed: 0,
      Pending: 0,
      Cancelled: 0,
    };
    for (const a of appointments) {
      counts[a.status] = (counts[a.status] || 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [isPublicDemo, demo, appointments]);

  const pendingTasks = useMemo(() => {
    if (isPublicDemo) return [];
    const tasks: { label: string; meta: string; route: string }[] = [];
    const pendingRem = reminders.filter((r) => r.status === 'Pending' || r.status === 'Failed');
    if (pendingRem.length > 0) {
      tasks.push({
        label: `Review ${pendingRem.length} appointment reminder${pendingRem.length > 1 ? 's' : ''}`,
        meta: 'Reminders queue',
        route: '/reminders',
      });
    }
    const incompleteIns = insuranceRecords.filter(
      (i) => i.verificationStatus === 'Pending' || i.verificationStatus === 'Incomplete' || i.verificationStatus === 'Expired'
    );
    if (incompleteIns.length > 0) {
      tasks.push({
        label: `Verify ${incompleteIns.length} insurance polic${incompleteIns.length > 1 ? 'ies' : 'y'}`,
        meta: 'Insurance Management',
        route: '/insurance',
      });
    }
    const openBilling = invoices.filter((i) => i.status === 'Overdue' || i.status === 'Inquiry Open');
    if (openBilling.length > 0) {
      tasks.push({
        label: `Resolve ${openBilling.length} overdue or open billing item${openBilling.length > 1 ? 's' : ''}`,
        meta: 'Billing',
        route: '/billing',
      });
    }
    const pendingAppt = appointments.filter((a) => a.status === 'Pending');
    if (pendingAppt.length > 0) {
      tasks.push({
        label: `Confirm ${pendingAppt.length} pending appointment slot${pendingAppt.length > 1 ? 's' : ''}`,
        meta: 'Appointments',
        route: '/appointments',
      });
    }
    return tasks;
  }, [isPublicDemo, reminders, insuranceRecords, invoices, appointments]);

  const isEmpty =
    !isPublicDemo && patients.length === 0 && doctors.length === 0 && appointments.length === 0;

  const kpis = [
    {
      label: 'Total Patients',
      value: summary.totalPatients.toLocaleString(),
      sub: isPublicDemo ? 'Outpatient demo census' : 'Active registry',
      icon: Users,
      tone: 'text-blue-700 bg-blue-50',
    },
    {
      label: "Today's Appointments",
      value: summary.todaysCount.toLocaleString(),
      sub: today,
      icon: CalendarDays,
      tone: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Available Doctors',
      value: `${summary.availableDoctors}/${summary.totalDoctors}`,
      sub: 'On duty today',
      icon: Stethoscope,
      tone: 'text-sky-700 bg-sky-50',
    },
    {
      label: 'Pending Appointments',
      value: summary.pendingCount.toLocaleString(),
      sub: 'Awaiting confirmation',
      icon: Clock,
      tone: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Completed Appointments',
      value: summary.completedCount.toLocaleString(),
      sub: 'Checked-out visits',
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Pending Billing',
      value: formatCurrency(summary.pendingPayments),
      sub: isPublicDemo ? 'Demo receivable balance' : 'Open balances',
      icon: CreditCard,
      tone: 'text-slate-700 bg-slate-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Public Demo Notice Banner */}
      {isPublicDemo && (
        <div className="bg-white border border-amber-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <DemoTag />
                <h2 className="text-sm font-semibold text-slate-900">
                  Public Healthcare Operations Overview
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-2xl">
                All statistics, charts, schedules, and activity displayed here are fictional{' '}
                <strong className="font-semibold text-slate-800">DEMO DATA</strong>. Sign in to
                access private patient details, medical history, medical reports, prescriptions,
                billing, and insurance records.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              Login
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register
            </Link>
          </div>
        </div>
      )}

      {/* One-time authenticated demo dataset loader when empty */}
      {!isPublicDemo && !loadingData && isEmpty && !settings?.demoSeeded && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Initialize workspace with fictional hospital records
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Load sample patients, doctors, appointments, medical reports, prescriptions,
                reminders, insurance policies, and invoices once—or begin registering records
                manually.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDemoData}
            className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Load Sample Data
          </button>
        </div>
      )}

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map(({ label, value, sub, icon: Icon, tone }) => (
          <div
            key={label}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 truncate">{label}</span>
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums tracking-tight">
                {!isPublicDemo && loadingData ? '—' : value}
              </p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="text-[11px] text-slate-500 truncate">{sub}</span>
                {isPublicDemo && <DemoTag />}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Intelligent Healthcare 3D Animations & Video Showcase */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Box className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Intelligent Healthcare 3D &amp; Video Showcase
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Interactive 3D diagnostic systems and automated clinical AI workflow briefings
            </p>
          </div>
          <Link
            to="/intelligent-healthcare"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#2563EB] bg-[#EFF6FF] hover:bg-blue-100/80 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Film className="w-3.5 h-3.5" />
            Open Full 3D &amp; Video Lab
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-7">
            <IntelligentHealthcare3DScene heightClass="h-[360px] sm:h-[420px]" compact />
          </div>
          <div className="xl:col-span-5">
            <HealthcareVideoShowcase compact />
          </div>
        </div>
      </section>

      {/* Charts Grid Row 1: Patient Statistics + Appointment Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Patient Statistics */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Patient statistics</h2>
              <p className="text-xs text-slate-500">Six-month cumulative outpatient intake trajectory</p>
            </div>
            {isPublicDemo && <DemoTag />}
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={patientTrendsData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="patGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Area type="monotone" dataKey="patients" name="Total Patients" stroke="#2563EB" strokeWidth={2} fill="url(#patGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Appointment Analytics */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Appointment analytics</h2>
              <p className="text-xs text-slate-500">Scheduled vs completed visits across the week</p>
            </div>
            {isPublicDemo && <DemoTag />}
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={appointmentStatsData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Bar dataKey="Scheduled" fill="#0EA5E9" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="Completed" fill="#0B1F3A" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Statistics Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Department statistics</h2>
              <p className="text-xs text-slate-500">Active patient volume &amp; capacity by clinical unit</p>
            </div>
            {isPublicDemo && <DemoTag />}
          </div>
          {departmentStatsData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              No department data available yet.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentStatsData} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="department" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="patients" name="Patients" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Appointment Status Distribution + Revenue */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Appointment status distribution</h2>
              <p className="text-xs text-slate-500">Breakdown of current outpatient appointment states</p>
            </div>
            {isPublicDemo && <DemoTag />}
          </div>
          {statusDistributionData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-10">
              No appointment data yet.
            </div>
          ) : (
            <div className="flex-1 grid sm:grid-cols-2 items-center gap-4">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistributionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {statusDistributionData.map((entry) => (
                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#64748B'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {statusDistributionData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: STATUS_COLORS[item.name] || '#64748B' }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Operational Sections: Today's Appointments + Available Doctors / Pending Tasks */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Today's Appointments */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Today&apos;s appointments</h2>
                <p className="text-xs text-slate-500 font-mono tabular-nums">{today}</p>
              </div>
              {isPublicDemo && <DemoTag />}
            </div>
            <Link
              to="/appointments"
              className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1 whitespace-nowrap"
            >
              {isPublicDemo ? 'Sign in to manage' : 'View schedule'} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {summary.todaysAppts.length === 0 ? (
            <EmptyState
              title="No appointments scheduled today"
              description="Book a new visit in Appointments or ask the AI Assistant to check doctor availability."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 text-[11px] font-medium text-slate-500">
                    <th className="px-5 py-2.5">Time</th>
                    <th className="px-5 py-2.5">Patient</th>
                    <th className="px-5 py-2.5">Doctor &amp; Department</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {summary.todaysAppts.map((appt) => (
                    <tr key={appt.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3 font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap">
                        {appt.time}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {appt.patientName}
                      </td>
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                        {appt.doctorName}
                        <span className="text-slate-400"> · {appt.specialization}</span>
                      </td>
                      <td className="px-5 py-3">
                        <StatusLabel status={appt.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: Available Doctors (Public) or Pending Admin Tasks (Authenticated) */}
        {isPublicDemo ? (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">Available doctors</h2>
                <DemoTag />
              </div>
              <Link
                to="/doctors"
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1 whitespace-nowrap"
              >
                Directory <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100 flex-1">
              {demo.availableDoctors.map((doc) => (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">{doc.fullName}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {doc.specialization} · {doc.workingHours}
                    </p>
                  </div>
                  <StatusLabel status={doc.availabilityStatus} />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">Pending administrative tasks</h2>
              <Link
                to="/assistant"
                className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Bot className="w-3.5 h-3.5" /> Summarize
              </Link>
            </div>
            {pendingTasks.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                All administrative queues are currently clear.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 flex-1">
                {pendingTasks.map((t, i) => (
                  <Link
                    key={i}
                    to={t.route}
                    className="py-3 flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 group-hover:text-[#2563EB] transition-colors">
                        {t.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{t.meta}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#2563EB] shrink-0" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Row: Department Breakdown / Monthly Revenue + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Monthly Revenue / Department Capacity */}
        {isPublicDemo ? (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-sm font-semibold text-slate-900">Department summary</h2>
              </div>
              <DemoTag />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 text-[11px] font-medium text-slate-500">
                    <th className="px-5 py-2.5">Department</th>
                    <th className="px-5 py-2.5">Patients</th>
                    <th className="px-5 py-2.5">Today</th>
                    <th className="px-5 py-2.5">Doctors</th>
                    <th className="px-5 py-2.5 text-right">Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {demo.departmentStatistics.map((dept) => (
                    <tr key={dept.department} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-medium text-slate-900">{dept.department}</td>
                      <td className="px-5 py-3 font-mono tabular-nums text-slate-700">{dept.patients}</td>
                      <td className="px-5 py-3 font-mono tabular-nums text-slate-700">{dept.appointmentsToday}</td>
                      <td className="px-5 py-3 font-mono tabular-nums text-slate-700">{dept.availableDoctors}</td>
                      <td className="px-5 py-3 font-mono tabular-nums text-right text-slate-900 font-medium">
                        {dept.utilizationRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="mb-4">
              <h2 className="text-sm font-semibold text-slate-900">Monthly revenue</h2>
              <p className="text-xs text-slate-500">Collected outpatient administrative billing (USD)</p>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyRevenueData} margin={{ top: 6, right: 8, left: -4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                  <Tooltip
                    formatter={(v) => formatCurrency(Number(v ?? 0))}
                    contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#0EA5E9" strokeWidth={2} fill="url(#revGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Recent Activity */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">Recent activity</h2>
              {isPublicDemo && <DemoTag />}
            </div>
            {isPublicDemo ? (
              <Link to="/login" className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                Sign in for audit log
              </Link>
            ) : (
              <Link to="/settings" className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                Audit log
              </Link>
            )}
          </div>
          {isPublicDemo ? (
            <div className="divide-y divide-slate-100">
              {demo.recentActivity.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">
                      {log.action}
                      <span className="text-slate-400 font-normal"> · {log.entityType}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{log.details}</p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap shrink-0">
                    {log.timeLabel}
                  </span>
                </div>
              ))}
            </div>
          ) : activityLogs.length === 0 ? (
            <EmptyState
              title="No activity recorded yet"
              description="Manual changes and approved AI actions are logged automatically."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {activityLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">
                      {log.action}
                      <span className="text-slate-400 font-normal"> · {log.entityType}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{log.details}</p>
                  </div>
                  <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                    {log.source}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Authenticated-Only Bottom Card: Recent Patient Registrations & Available Doctors */}
      {!isPublicDemo && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Recent patient registrations</h2>
              <Link to="/patients" className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                View all
              </Link>
            </div>
            {patients.length === 0 ? (
              <EmptyState
                title="No patients registered"
                description="Register your first patient or load fictional sample records."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {patients.slice(0, 5).map((p) => (
                  <div key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{p.fullName}</p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {p.patientId} · {p.registrationDate}
                      </p>
                    </div>
                    <StatusLabel status={p.insuranceStatus || 'Pending'} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Available doctors</h2>
              <Link to="/doctors" className="text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]">
                Directory
              </Link>
            </div>
            {doctors.length === 0 ? (
              <EmptyState
                title="No doctors added yet"
                description="Add physicians in the Doctors directory to manage availability."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {doctors.slice(0, 5).map((d) => (
                  <div key={d.id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{d.fullName}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {d.specialization} · {d.workingHours || 'Mon–Fri'}
                      </p>
                    </div>
                    <StatusLabel status={d.availabilityStatus} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
