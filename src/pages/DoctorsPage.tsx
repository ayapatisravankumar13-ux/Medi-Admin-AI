import React, { useState, useMemo } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, Phone, Mail, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  ConfirmDialog,
  EmptyState,
  AvatarWithFallback,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { createDoctor, updateDoctor, deleteDoctor } from '../services/dataService';
import { DoctorRecord, DoctorAvailability, PATTERNS, FIELD_LIMITS } from '../types/models';

const SPECIALIZATIONS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Orthopedics',
  'Internal Medicine',
  'Dermatology',
  'Radiology',
  'Emergency Medicine',
];

const emptyDoctor = {
  doctorId: '',
  fullName: '',
  specialization: 'Cardiology',
  phone: '',
  email: '',
  availabilityStatus: 'Available' as DoctorAvailability,
  workingHours: 'Mon–Fri, 08:30–17:00',
  avatarUrl: '',
};

export const DoctorsPage: React.FC = () => {
  const { doctors, appointments, firebaseUser, profile, refreshData, pushToast } = useApp();

  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<DoctorRecord | null>(null);
  const [viewing, setViewing] = useState<DoctorRecord | null>(null);
  const [deleting, setDeleting] = useState<DoctorRecord | null>(null);
  const [form, setForm] = useState(emptyDoctor);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const specializationOptions = useMemo(() => {
    const set = new Set([...SPECIALIZATIONS, ...doctors.map((d) => d.specialization)]);
    return ['All', ...Array.from(set)];
  }, [doctors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const matchSearch =
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.doctorId.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q);
      const matchSpec = specFilter === 'All' || d.specialization === specFilter;
      return matchSearch && matchSpec;
    });
  }, [doctors, search, specFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyDoctor,
      doctorId: `DOC-${Math.floor(210 + Math.random() * 780)}`,
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (d: DoctorRecord) => {
    setEditing(d);
    setForm({
      doctorId: d.doctorId,
      fullName: d.fullName,
      specialization: d.specialization,
      phone: d.phone,
      email: d.email,
      availabilityStatus: d.availabilityStatus,
      workingHours: d.workingHours || 'Mon–Fri, 08:30–17:00',
      avatarUrl: d.avatarUrl || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!PATTERNS.CODE_ID.test(form.doctorId.trim().toUpperCase())) {
      next.doctorId = 'Use uppercase letters, digits, or hyphens.';
    }
    if (form.fullName.trim().length < FIELD_LIMITS.NAME_MIN) {
      next.fullName = 'Enter the doctor’s full name.';
    }
    if (form.phone.trim().length < FIELD_LIMITS.PHONE_MIN) {
      next.phone = 'Enter a valid phone number.';
    }
    if (!PATTERNS.EMAIL.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !validate()) return;
    setSaving(true);
    try {
      if (editing) {
        await updateDoctor(firebaseUser.uid, profile.displayName, editing.id, form);
        pushToast(`Updated ${form.fullName}`);
      } else {
        await createDoctor(firebaseUser.uid, profile.displayName, form);
        pushToast(`Added ${form.fullName}`);
      }
      setFormOpen(false);
      await refreshData();
    } catch {
      pushToast('Unable to save doctor record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!firebaseUser || !profile || !deleting) return;
    try {
      await deleteDoctor(firebaseUser.uid, profile.displayName, deleting.id, deleting.fullName);
      pushToast(`Removed ${deleting.fullName}`, 'info');
      setDeleting(null);
      await refreshData();
    } catch {
      pushToast('Could not remove doctor.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search doctors by name, ID, or specialty..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <select
            value={specFilter}
            onChange={(e) => setSpecFilter(e.target.value)}
            aria-label="Filter by specialization"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            {specializationOptions.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All specializations' : s}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Doctor
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl">
          <EmptyState
            title="No doctors match your filters"
            description="Add a physician profile or clear the specialization filter."
            actionLabel="Add Doctor"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((d) => {
            const activeAppts = appointments.filter(
              (a) => a.doctorDocId === d.id && a.status !== 'Cancelled'
            ).length;
            return (
              <div
                key={d.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarWithFallback
                        src={d.avatarUrl}
                        name={d.fullName}
                        sizeClass="w-12 h-12 text-sm"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 truncate">
                          {d.fullName}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {d.specialization} · <span className="font-mono">{d.doctorId}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-mono tabular-nums">{d.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{d.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{d.workingHours || 'Mon–Fri, 08:30–17:00'}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <StatusLabel status={d.availabilityStatus} />
                    <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                      {activeAppts} visits
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setViewing(d)}
                      title="View profile"
                      className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(d)}
                      title="Edit doctor"
                      className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(d)}
                      title="Remove doctor"
                      className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit doctor profile' : 'Add physician'}
        subtitle="Manage directory contact details and scheduling availability"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Doctor ID</label>
              <input
                type="text"
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value.toUpperCase() })}
                className={`${inputClass} font-mono`}
                placeholder="DOC-206"
              />
              {errors.doctorId && <p className="text-[11px] text-red-600 mt-1">{errors.doctorId}</p>}
            </div>
            <div>
              <label className={labelClass}>Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputClass}
                placeholder="Dr. Full Name"
              />
              {errors.fullName && <p className="text-[11px] text-red-600 mt-1">{errors.fullName}</p>}
            </div>
            <div>
              <label className={labelClass}>Specialization</label>
              <select
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                className={inputClass}
              >
                {SPECIALIZATIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Availability Status</label>
              <select
                value={form.availabilityStatus}
                onChange={(e) =>
                  setForm({ ...form, availabilityStatus: e.target.value as DoctorAvailability })
                }
                className={inputClass}
              >
                <option value="Available">Available</option>
                <option value="In Consultation">In Consultation</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputClass}
              />
              {errors.phone && <p className="text-[11px] text-red-600 mt-1">{errors.phone}</p>}
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputClass}
              />
              {errors.email && <p className="text-[11px] text-red-600 mt-1">{errors.email}</p>}
            </div>
          </div>
          <div>
            <label className={labelClass}>Working Hours</label>
            <input
              type="text"
              value={form.workingHours}
              onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
              className={inputClass}
              placeholder="Mon–Fri, 08:30–17:00"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Doctor'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Profile Modal */}
      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.fullName || 'Doctor Profile'}
        subtitle={viewing ? `${viewing.specialization} · ${viewing.doctorId}` : undefined}
      >
        {viewing && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <AvatarWithFallback
                src={viewing.avatarUrl}
                name={viewing.fullName}
                sizeClass="w-16 h-16 text-base"
              />
              <div className="space-y-1">
                <StatusLabel status={viewing.availabilityStatus} />
                <p className="text-slate-600">{viewing.workingHours}</p>
                <p className="text-slate-500 font-mono">{viewing.phone} · {viewing.email}</p>
              </div>
            </div>
            <div>
              <p className="font-semibold text-slate-900 mb-2">Scheduled Appointments</p>
              {appointments.filter((a) => a.doctorDocId === viewing.id).length === 0 ? (
                <p className="text-slate-500">No appointments assigned yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {appointments
                    .filter((a) => a.doctorDocId === viewing.id)
                    .map((a) => (
                      <div key={a.id} className="px-3 py-2 flex items-center justify-between">
                        <span>
                          <span className="font-mono tabular-nums font-medium">{a.date} {a.time}</span>
                          <span className="text-slate-500"> · {a.patientName}</span>
                        </span>
                        <StatusLabel status={a.status} />
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Remove doctor record?"
        description={`Remove ${deleting?.fullName} from the hospital directory?`}
        confirmLabel="Remove Doctor"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};
