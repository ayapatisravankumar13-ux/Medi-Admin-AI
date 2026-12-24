import React, { useState, useMemo } from 'react';
import { Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  ConfirmDialog,
  EmptyState,
  SkeletonRows,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import {
  createPatient,
  updatePatient,
  deletePatient,
} from '../services/dataService';
import {
  PatientRecord,
  PatientStatus,
  PATTERNS,
  FIELD_LIMITS,
  getTodayISO,
} from '../types/models';

const initialForm = {
  patientId: '',
  fullName: '',
  phone: '',
  email: '',
  dateOfBirth: '',
  registrationDate: getTodayISO(),
  status: 'Active' as PatientStatus,
  insuranceStatus: 'Pending' as 'Verified' | 'Pending' | 'Expired' | 'None',
  notes: '',
};

export const PatientsPage: React.FC = () => {
  const {
    patients,
    appointments,
    insuranceRecords,
    invoices,
    loadingData,
    firebaseUser,
    profile,
    refreshData,
    pushToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [insuranceFilter, setInsuranceFilter] = useState<'All' | 'Verified' | 'Pending' | 'Expired'>('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PatientRecord | null>(null);
  const [viewing, setViewing] = useState<PatientRecord | null>(null);
  const [deleting, setDeleting] = useState<PatientRecord | null>(null);

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const matchQuery =
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.patientId.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchIns =
        insuranceFilter === 'All' || (p.insuranceStatus || 'Pending') === insuranceFilter;
      return matchQuery && matchStatus && matchIns;
    });
  }, [patients, search, statusFilter, insuranceFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...initialForm,
      patientId: `PAT-${Math.floor(1010 + Math.random() * 8900)}`,
      registrationDate: getTodayISO(),
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (p: PatientRecord) => {
    setEditing(p);
    setForm({
      patientId: p.patientId,
      fullName: p.fullName,
      phone: p.phone,
      email: p.email,
      dateOfBirth: p.dateOfBirth,
      registrationDate: p.registrationDate,
      status: p.status,
      insuranceStatus: p.insuranceStatus || 'Pending',
      notes: p.notes || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!PATTERNS.CODE_ID.test(form.patientId.trim().toUpperCase()) || form.patientId.trim().length < 3) {
      next.patientId = 'Use uppercase letters, digits, or hyphens (min 3 chars).';
    }
    if (form.fullName.trim().length < FIELD_LIMITS.NAME_MIN || form.fullName.trim().length > FIELD_LIMITS.NAME_MAX) {
      next.fullName = 'Full name must be between 2 and 120 characters.';
    }
    if (form.phone.trim().length < FIELD_LIMITS.PHONE_MIN) {
      next.phone = 'Enter a valid phone number.';
    }
    if (!PATTERNS.EMAIL.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!PATTERNS.DATE.test(form.dateOfBirth)) {
      next.dateOfBirth = 'Select a valid date of birth.';
    }
    if (!PATTERNS.DATE.test(form.registrationDate)) {
      next.registrationDate = 'Select a valid registration date.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !validate()) return;
    setSubmitting(true);
    try {
      if (editing) {
        await updatePatient(firebaseUser.uid, profile.displayName, editing.id, form);
        pushToast(`Updated ${form.fullName}`);
      } else {
        await createPatient(firebaseUser.uid, profile.displayName, form);
        pushToast(`Registered ${form.fullName}`);
      }
      setFormOpen(false);
      await refreshData();
    } catch {
      pushToast('Unable to save patient record.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!firebaseUser || !profile || !deleting) return;
    try {
      await deletePatient(firebaseUser.uid, profile.displayName, deleting.id, deleting.fullName);
      pushToast(`Removed ${deleting.fullName}`, 'info');
      setDeleting(null);
      await refreshData();
    } catch {
      pushToast('Could not remove patient record.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, or patient ID..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Inactive')}
            aria-label="Filter by status"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={insuranceFilter}
            onChange={(e) =>
              setInsuranceFilter(e.target.value as 'All' | 'Verified' | 'Pending' | 'Expired')
            }
            aria-label="Filter by insurance"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="All">All insurance</option>
            <option value="Verified">Verified</option>
            <option value="Pending">Pending</option>
            <option value="Expired">Expired</option>
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Register Patient
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium text-slate-900">Patient Registry</span>
          <span className="font-mono tabular-nums">{filtered.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="px-4 py-2.5 whitespace-nowrap">Patient ID</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Full Name</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Phone</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Email</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Date of Birth</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Registered</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Insurance</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-2.5 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            {loadingData ? (
              <SkeletonRows rows={6} cols={9} />
            ) : filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={9}>
                    <EmptyState
                      title="No matching patient records"
                      description="Register a new patient or adjust your search and filter criteria."
                      actionLabel="Register Patient"
                      onAction={openCreate}
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                      {p.patientId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                      {p.fullName}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {p.phone}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{p.email}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {p.dateOfBirth}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {p.registrationDate}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={p.insuranceStatus || 'Pending'} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={p.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setViewing(p)}
                          title="View details"
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          title="Edit patient"
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(p)}
                          title="Delete patient"
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit patient record' : 'Register new patient'}
        subtitle="Validated administrative contact and intake fields"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Patient ID</label>
              <input
                type="text"
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value.toUpperCase() })}
                className={`${inputClass} font-mono`}
                placeholder="PAT-1008"
              />
              {errors.patientId && <p className="text-[11px] text-red-600 mt-1">{errors.patientId}</p>}
            </div>
            <div>
              <label className={labelClass}>Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputClass}
                placeholder="Full legal name"
              />
              {errors.fullName && <p className="text-[11px] text-red-600 mt-1">{errors.fullName}</p>}
            </div>
            <div>
              <label className={labelClass}>Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
                placeholder="+1 (555) 301-0000"
              />
              {errors.phone && <p className="text-[11px] text-red-600 mt-1">{errors.phone}</p>}
            </div>
            <div>
              <label className={labelClass}>Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
                placeholder="patient@example.org"
              />
              {errors.email && <p className="text-[11px] text-red-600 mt-1">{errors.email}</p>}
            </div>
            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className={inputClass}
              />
              {errors.dateOfBirth && <p className="text-[11px] text-red-600 mt-1">{errors.dateOfBirth}</p>}
            </div>
            <div>
              <label className={labelClass}>Registration Date</label>
              <input
                type="date"
                value={form.registrationDate}
                onChange={(e) => setForm({ ...form, registrationDate: e.target.value })}
                className={inputClass}
              />
              {errors.registrationDate && <p className="text-[11px] text-red-600 mt-1">{errors.registrationDate}</p>}
            </div>
            <div>
              <label className={labelClass}>Record Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PatientStatus })}
                className={inputClass}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Insurance Status</label>
              <select
                value={form.insuranceStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    insuranceStatus: e.target.value as 'Verified' | 'Pending' | 'Expired' | 'None',
                  })
                }
                className={inputClass}
              >
                <option value="Verified">Verified</option>
                <option value="Pending">Pending</option>
                <option value="Expired">Expired</option>
                <option value="None">None</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Administrative Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              className={inputClass}
              placeholder="Preferred reminder channel or intake notes (no clinical diagnoses)."
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Register Patient'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.fullName || 'Patient Profile'}
        subtitle={viewing ? `${viewing.patientId} · Registered ${viewing.registrationDate}` : undefined}
      >
        {viewing && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-slate-500">Phone</p>
                <p className="font-mono font-medium text-slate-900 mt-0.5">{viewing.phone}</p>
              </div>
              <div>
                <p className="text-slate-500">Email</p>
                <p className="font-medium text-slate-900 mt-0.5 break-all">{viewing.email}</p>
              </div>
              <div>
                <p className="text-slate-500">Date of Birth</p>
                <p className="font-mono font-medium text-slate-900 mt-0.5">{viewing.dateOfBirth}</p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <div className="mt-0.5">
                  <StatusLabel status={viewing.status} />
                </div>
              </div>
            </div>

            {viewing.notes && (
              <div>
                <p className="text-slate-500 mb-1">Administrative Notes</p>
                <p className="text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-3 leading-relaxed">
                  {viewing.notes}
                </p>
              </div>
            )}

            <div>
              <p className="font-semibold text-slate-900 mb-2">Linked Appointments</p>
              {appointments.filter((a) => a.patientName === viewing.fullName).length === 0 ? (
                <p className="text-slate-500">No appointments recorded for this patient.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {appointments
                    .filter((a) => a.patientName === viewing.fullName)
                    .map((a) => (
                      <div key={a.id} className="px-3 py-2 flex items-center justify-between">
                        <span>
                          <span className="font-mono tabular-nums font-medium">{a.date} {a.time}</span>
                          <span className="text-slate-500"> · {a.doctorName}</span>
                        </span>
                        <StatusLabel status={a.status} />
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="font-semibold text-slate-900 mb-1.5">Insurance Policies</p>
                <p className="text-slate-600 font-mono tabular-nums">
                  {insuranceRecords.filter((r) => r.patientName === viewing.fullName).length} on file
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 mb-1.5">Billing Invoices</p>
                <p className="text-slate-600 font-mono tabular-nums">
                  {invoices.filter((i) => i.patientName === viewing.fullName).length} recorded
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete patient record?"
        description={`This removes ${deleting?.fullName}'s registration entry from the active registry.`}
        confirmLabel="Delete Patient"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};
