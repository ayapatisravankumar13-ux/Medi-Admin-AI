import React, { useState, useMemo } from 'react';
import { Plus, Upload, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  EmptyState,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { createInsuranceRecord, updateInsuranceRecord } from '../services/dataService';
import { InsuranceVerificationStatus, offsetDateISO } from '../types/models';

export const InsurancePage: React.FC = () => {
  const { insuranceRecords, patients, firebaseUser, profile, refreshData, pushToast } = useApp();

  const [filter, setFilter] = useState<'All' | 'Expiring Soon' | InsuranceVerificationStatus>('All');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientName: '',
    provider: '',
    policyNumber: '',
    expiryDate: offsetDateISO(180),
    verificationStatus: 'Pending' as InsuranceVerificationStatus,
    documentName: '',
    coverageSummary: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const soonDate = offsetDateISO(30);

  const expiringCount = useMemo(
    () => insuranceRecords.filter((i) => i.expiryDate <= soonDate || i.verificationStatus === 'Expired').length,
    [insuranceRecords, soonDate]
  );

  const filtered = useMemo(() => {
    if (filter === 'All') return insuranceRecords;
    if (filter === 'Expiring Soon') {
      return insuranceRecords.filter((i) => i.expiryDate <= soonDate || i.verificationStatus === 'Expired');
    }
    return insuranceRecords.filter((i) => i.verificationStatus === filter);
  }, [insuranceRecords, filter, soonDate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setSaving(true);
    try {
      await createInsuranceRecord(firebaseUser.uid, profile.displayName, {
        recordId: `INS-${Math.floor(510 + Math.random() * 489)}`,
        ...form,
      });
      setOpen(false);
      pushToast('Insurance policy added');
      await refreshData();
    } catch {
      pushToast('Unable to save insurance policy.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async (docId: string, status: InsuranceVerificationStatus) => {
    if (!firebaseUser || !profile) return;
    try {
      await updateInsuranceRecord(firebaseUser.uid, profile.displayName, docId, {
        verificationStatus: status,
      });
      pushToast(`Policy status updated to ${status}`);
      await refreshData();
    } catch {
      pushToast('Failed to update verification status.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {expiringCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>{expiringCount}</strong> insurance polic{expiringCount > 1 ? 'ies are' : 'y is'} expired or expiring within 30 days.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFilter('Expiring Soon')}
            className="font-medium underline whitespace-nowrap"
          >
            Review expiring
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 w-fit">
          {(['All', 'Pending', 'Incomplete', 'Expiring Soon', 'Verified', 'Expired'] as const).map((t) => (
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
              provider: '',
              policyNumber: '',
              expiryDate: offsetDateISO(180),
              verificationStatus: 'Pending',
              documentName: '',
              coverageSummary: '',
              notes: '',
            });
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Policy
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">Insurance Documentation & Policies</span>
          <span className="font-mono tabular-nums text-slate-500">{filtered.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="px-4 py-2.5">Record</th>
                <th className="px-4 py-2.5">Patient</th>
                <th className="px-4 py-2.5">Provider</th>
                <th className="px-4 py-2.5">Policy Number</th>
                <th className="px-4 py-2.5">Expiry</th>
                <th className="px-4 py-2.5">Document</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            {filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={8}>
                    <EmptyState
                      title="No insurance records found"
                      description="Add fictional insurance documentation to track verification and expiry."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((ins) => {
                  const isSoon = ins.expiryDate <= soonDate && ins.verificationStatus !== 'Expired';
                  return (
                    <tr key={ins.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-slate-600">{ins.recordId}</td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{ins.patientName}</td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{ins.provider}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{ins.policyNumber}</td>
                      <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                        <span className={isSoon || ins.verificationStatus === 'Expired' ? 'text-amber-700 font-semibold' : 'text-slate-600'}>
                          {ins.expiryDate}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-[160px] truncate">
                        {ins.documentName || 'Not attached'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={ins.verificationStatus} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {ins.verificationStatus !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => handleVerify(ins.id, 'Verified')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 rounded hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Verify
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            )}
          </table>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add insurance policy"
        subtitle="Use fictional policy numbers for demonstration purposes"
      >
        <form onSubmit={handleSave} className="space-y-4">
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
              <label className={labelClass}>Insurance Provider</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className={inputClass}
                placeholder="e.g., Aetna Health"
              />
            </div>
            <div>
              <label className={labelClass}>Policy Number</label>
              <input
                type="text"
                required
                minLength={3}
                value={form.policyNumber}
                onChange={(e) => setForm({ ...form, policyNumber: e.target.value })}
                className={`${inputClass} font-mono`}
                placeholder="AET-00000-00"
              />
            </div>
            <div>
              <label className={labelClass}>Expiry Date</label>
              <input
                type="date"
                required
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Verification Status</label>
              <select
                value={form.verificationStatus}
                onChange={(e) =>
                  setForm({ ...form, verificationStatus: e.target.value as InsuranceVerificationStatus })
                }
                className={inputClass}
              >
                <option value="Pending">Pending</option>
                <option value="Incomplete">Incomplete</option>
                <option value="Verified">Verified</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Attach Policy File (Metadata)</label>
              <label className="flex items-center gap-2 px-3 py-2 text-xs border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 text-slate-600">
                <Upload className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{form.documentName || 'Select PDF/JPG...'}</span>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setForm({ ...form, documentName: file.name });
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Policy'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
