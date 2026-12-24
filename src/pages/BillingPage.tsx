import React, { useState, useMemo } from 'react';
import { Plus, CheckCircle2, MessageSquareText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  EmptyState,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { createInvoice, updateInvoice } from '../services/dataService';
import { InvoiceRecord, InvoiceStatus, formatCurrency, offsetDateISO } from '../types/models';

export const BillingPage: React.FC = () => {
  const { invoices, patients, firebaseUser, profile, refreshData, pushToast } = useApp();

  const [filter, setFilter] = useState<'All' | InvoiceStatus>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [inquiryTarget, setInquiryTarget] = useState<InvoiceRecord | null>(null);
  const [inquiryNotes, setInquiryNotes] = useState('');

  const [form, setForm] = useState({
    patientName: '',
    serviceDescription: '',
    amount: 250,
    paidAmount: 0,
    dueDate: offsetDateISO(14),
    status: 'Pending' as InvoiceStatus,
    inquiryNotes: '',
  });
  const [saving, setSaving] = useState(false);

  const metrics = useMemo(() => {
    const totalPaid = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalOutstanding = invoices.reduce((s, i) => s + i.balanceDue, 0);
    const openInquiries = invoices.filter((i) => i.status === 'Inquiry Open').length;
    return { totalPaid, totalOutstanding, openInquiries };
  }, [invoices]);

  const filtered = useMemo(
    () => invoices.filter((i) => filter === 'All' || i.status === filter),
    [invoices, filter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setSaving(true);
    try {
      await createInvoice(firebaseUser.uid, profile.displayName, {
        invoiceId: `INV-${Math.floor(610 + Math.random() * 389)}`,
        ...form,
      });
      setCreateOpen(false);
      pushToast('Administrative invoice generated');
      await refreshData();
    } catch {
      pushToast('Could not generate invoice.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const markPaid = async (inv: InvoiceRecord) => {
    if (!firebaseUser || !profile) return;
    try {
      await updateInvoice(firebaseUser.uid, profile.displayName, inv.id, {
        paidAmount: inv.amount,
        balanceDue: 0,
        status: 'Paid',
      });
      pushToast(`Invoice ${inv.invoiceId} marked Paid`);
      await refreshData();
    } catch {
      pushToast('Failed to update invoice.', 'error');
    }
  };

  const saveInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !inquiryTarget) return;
    try {
      await updateInvoice(firebaseUser.uid, profile.displayName, inquiryTarget.id, {
        status: 'Inquiry Open',
        inquiryNotes,
      });
      setInquiryTarget(null);
      pushToast(`Billing inquiry logged for ${inquiryTarget.invoiceId}`);
      await refreshData();
    } catch {
      pushToast('Failed to save inquiry.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Paid Invoices Total</p>
          <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
            {formatCurrency(metrics.totalPaid)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Outstanding Balance</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
            {formatCurrency(metrics.totalOutstanding)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Open Billing Inquiries</p>
          <p className="font-mono text-xl font-semibold text-amber-700 tabular-nums mt-1">
            {metrics.openInquiries}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 w-fit">
          {(['All', 'Pending', 'Paid', 'Overdue', 'Inquiry Open'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                filter === t ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setForm({
              patientName: patients[0]?.fullName || '',
              serviceDescription: '',
              amount: 250,
              paidAmount: 0,
              dueDate: offsetDateISO(14),
              status: 'Pending',
              inquiryNotes: '',
            });
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Generate Invoice
        </button>
      </div>

      {/* Invoices Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">Administrative Billing Records</span>
          <span className="text-[11px] text-slate-500">Demo ledger — no live payment processing</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="px-4 py-2.5">Invoice</th>
                <th className="px-4 py-2.5">Patient</th>
                <th className="px-4 py-2.5">Service</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5 text-right">Paid</th>
                <th className="px-4 py-2.5 text-right">Balance</th>
                <th className="px-4 py-2.5">Due</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            {filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      title="No billing records match this filter"
                      description="Generate an invoice to track outpatient balances and inquiries."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-medium text-slate-700 whitespace-nowrap">
                      {inv.invoiceId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {inv.patientName}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">
                      {inv.serviceDescription}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-900 whitespace-nowrap">
                      {formatCurrency(inv.amount)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right text-emerald-700 whitespace-nowrap">
                      {formatCurrency(inv.paidAmount)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrency(inv.balanceDue)}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {inv.dueDate}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={inv.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setInquiryTarget(inv);
                            setInquiryNotes(inv.inquiryNotes || '');
                          }}
                          title="Manage inquiry"
                          className="p-1.5 rounded-md text-slate-500 hover:text-amber-700 hover:bg-amber-50"
                        >
                          <MessageSquareText className="w-3.5 h-3.5" />
                        </button>
                        {inv.status !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() => markPaid(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 rounded hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Record Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Generate administrative invoice"
        subtitle="Record outpatient billing without live card processing"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Patient Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.patientName}
                onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Due Date</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Total Amount (USD)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div>
              <label className={labelClass}>Paid Amount (USD)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.paidAmount}
                onChange={(e) => setForm({ ...form, paidAmount: Number(e.target.value) })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Service Description</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.serviceDescription}
              onChange={(e) => setForm({ ...form, serviceDescription: e.target.value })}
              className={inputClass}
              placeholder="e.g., Outpatient Cardiology Consultation"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
            >
              {saving ? 'Generating...' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inquiry Modal */}
      <Modal
        open={Boolean(inquiryTarget)}
        onClose={() => setInquiryTarget(null)}
        title={`Billing inquiry · ${inquiryTarget?.invoiceId || ''}`}
        subtitle={inquiryTarget?.patientName}
      >
        <form onSubmit={saveInquiry} className="space-y-4">
          <div>
            <label className={labelClass}>Inquiry Notes & Follow-up</label>
            <textarea
              rows={4}
              value={inquiryNotes}
              onChange={(e) => setInquiryNotes(e.target.value)}
              className={inputClass}
              placeholder="Record patient question or co-pay reconciliation note..."
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setInquiryTarget(null)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
            >
              Save Inquiry Note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
