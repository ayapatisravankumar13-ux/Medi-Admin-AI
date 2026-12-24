import React, { useState, useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatCurrency } from '../types/models';

type RangeKey = '7d' | '30d' | '90d' | '1y';

export const ReportsPage: React.FC = () => {
  const {
    patients,
    doctors,
    appointments,
    reminders,
    insuranceRecords,
    invoices,
    activityLogs,
    pushToast,
  } = useApp();

  const [range, setRange] = useState<RangeKey>('30d');

  const multiplier = range === '7d' ? 0.35 : range === '30d' ? 1 : range === '90d' ? 2.6 : 9.4;

  const stats = useMemo(() => {
    const activePatients = patients.filter((p) => p.status === 'Active').length;
    const completed = appointments.filter((a) => a.status === 'Completed').length;
    const billed = invoices.reduce((s, i) => s + i.amount, 0);
    const collected = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const aiActions = activityLogs.filter((l) => l.source === 'AI Approved').length;
    const pendingTasks =
      reminders.filter((r) => r.status === 'Pending' || r.status === 'Failed').length +
      insuranceRecords.filter((i) => i.verificationStatus !== 'Verified').length +
      invoices.filter((i) => i.status === 'Overdue' || i.status === 'Inquiry Open').length;

    return { activePatients, completed, billed, collected, aiActions, pendingTasks };
  }, [patients, appointments, invoices, activityLogs, reminders, insuranceRecords]);

  const doctorWorkload = useMemo(() => {
    return doctors.map((d) => ({
      name: d.fullName.replace(/^Dr\.\s+/, ''),
      visits: appointments.filter((a) => a.doctorDocId === d.id && a.status !== 'Cancelled').length,
    }));
  }, [doctors, appointments]);

  const billingSummary = useMemo(() => {
    const base = [
      { period: 'Jul', billed: 16200, collected: 14200 },
      { period: 'Aug', billed: 18400, collected: 16850 },
      { period: 'Sep', billed: 17900, collected: 15900 },
      { period: 'Oct', billed: 21500, collected: 19400 },
      { period: 'Nov', billed: 23100, collected: 21300 },
      { period: 'Dec', billed: Math.max(24000, Math.round(stats.billed * multiplier)), collected: Math.max(22000, Math.round(stats.collected * multiplier)) },
    ];
    return range === '7d' ? base.slice(-2) : range === '30d' ? base.slice(-4) : base;
  }, [range, stats.billed, stats.collected, multiplier]);

  const aiTrend = useMemo(
    () => [
      { label: 'Week 1', manual: 18, aiApproved: 4 },
      { label: 'Week 2', manual: 15, aiApproved: 7 },
      { label: 'Week 3', manual: 12, aiApproved: 9 },
      { label: 'Week 4', manual: 10, aiApproved: Math.max(11, stats.aiActions) },
    ],
    [stats.aiActions]
  );

  const exportCsv = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Date Range', range],
      ['Active Patients', String(stats.activePatients)],
      ['Total Doctors', String(doctors.length)],
      ['Completed Appointments', String(stats.completed)],
      ['Total Billed (USD)', stats.billed.toFixed(2)],
      ['Total Collected (USD)', stats.collected.toFixed(2)],
      ['Pending Administrative Tasks', String(stats.pendingTasks)],
      ['AI Approved Actions', String(stats.aiActions)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medi_admin_report_${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported analytics summary CSV', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 w-fit">
          {(
            [
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: '1y', label: '1 Year' },
            ] as const
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                range === r.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Active Patients</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {stats.activePatients}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Completed Visits</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {stats.completed}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Total Billed</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(stats.billed)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">AI Approved Actions</p>
          <p className="font-mono text-2xl font-semibold text-[#2563EB] tabular-nums mt-1">
            {stats.aiActions}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Doctor workload</h2>
          <p className="text-xs text-slate-500 mb-4">Active assigned appointments per physician</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={doctorWorkload} layout="vertical" margin={{ left: 16, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} width={95} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Bar dataKey="visits" fill="#0B1F3A" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">Monthly billing summary</h2>
          <p className="text-xs text-slate-500 mb-4">Billed vs collected revenue</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={billingSummary}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => formatCurrency(Number(v ?? 0))} contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Bar dataKey="billed" fill="#CBD5E1" radius={[4, 4, 0, 0]} maxBarSize={22} />
                <Bar dataKey="collected" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900">AI automation activity</h2>
          <p className="text-xs text-slate-500 mb-4">Manual vs human-approved AI administrative actions</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={aiTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Area type="monotone" dataKey="manual" stroke="#64748B" fill="#E2E8F0" fillOpacity={0.35} />
                <Area type="monotone" dataKey="aiApproved" stroke="#2563EB" fill="#DBEAFE" fillOpacity={0.55} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Pending administrative task snapshot</h2>
            <p className="text-xs text-slate-500 mb-4">Open queues requiring staff verification</p>
            <div className="divide-y divide-slate-100 text-xs">
              <div className="py-3 flex justify-between">
                <span className="text-slate-600">Pending / failed reminders</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {reminders.filter((r) => r.status === 'Pending' || r.status === 'Failed').length}
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-slate-600">Unverified or expiring insurance</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {insuranceRecords.filter((i) => i.verificationStatus !== 'Verified').length}
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-slate-600">Overdue invoices &amp; inquiries</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {invoices.filter((i) => i.status === 'Overdue' || i.status === 'Inquiry Open').length}
                </span>
              </div>
              <div className="py-3 flex justify-between">
                <span className="text-slate-600">Total audit events logged</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {activityLogs.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
