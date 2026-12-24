import React, { useState, useMemo } from 'react';
import { Plus, CheckCircle2, Send, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  EmptyState,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { createReminder, updateReminder } from '../services/dataService';
import { ReminderChannel, ReminderStatus, offsetDateISO } from '../types/models';

const TABS: ('All' | 'Upcoming' | 'Pending' | 'Sent' | 'Failed')[] = [
  'All',
  'Upcoming',
  'Pending',
  'Sent',
  'Failed',
];

export const RemindersPage: React.FC = () => {
  const { reminders, patients, appointments, firebaseUser, profile, refreshData, pushToast } =
    useApp();

  const [tab, setTab] = useState<'All' | 'Upcoming' | 'Pending' | 'Sent' | 'Failed'>('All');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    patientName: '',
    doctorName: '',
    appointmentId: '',
    channel: 'SMS' as ReminderChannel,
    scheduledFor: `${offsetDateISO(1)} 08:30`,
    message: '',
  });
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (tab === 'All') return reminders;
    if (tab === 'Upcoming') return reminders.filter((r) => r.status === 'Approved' || r.status === 'Pending');
    return reminders.filter((r) => r.status === tab);
  }, [reminders, tab]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setSaving(true);
    try {
      await createReminder(firebaseUser.uid, profile.displayName, {
        reminderId: `REM-${Math.floor(410 + Math.random() * 589)}`,
        appointmentId: form.appointmentId,
        patientName: form.patientName.trim(),
        doctorName: form.doctorName.trim(),
        channel: form.channel,
        scheduledFor: form.scheduledFor.trim(),
        message: form.message.trim(),
        status: 'Pending',
        approvedBy: '',
      });
      setOpen(false);
      pushToast('Reminder draft created for approval');
      await refreshData();
    } catch {
      pushToast('Unable to save reminder.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const transition = async (id: string, status: ReminderStatus, label: string) => {
    if (!firebaseUser || !profile) return;
    try {
      await updateReminder(
        firebaseUser.uid,
        profile.displayName,
        id,
        {
          status,
          ...(status === 'Approved' || status === 'Sent' ? { approvedBy: profile.displayName } : {}),
        },
        label
      );
      pushToast(`Reminder marked ${status}`);
      await refreshData();
    } catch {
      pushToast('Could not update reminder status.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80 w-fit">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const firstAppt = appointments.find((a) => a.status === 'Scheduled' || a.status === 'Pending');
            setForm({
              patientName: firstAppt?.patientName || patients[0]?.fullName || '',
              doctorName: firstAppt?.doctorName || '',
              appointmentId: firstAppt?.appointmentId || '',
              channel: 'SMS',
              scheduledFor: `${offsetDateISO(1)} 08:30`,
              message: firstAppt
                ? `Reminder: Your visit with ${firstAppt.doctorName} is scheduled on ${firstAppt.date} at ${firstAppt.time}.`
                : 'Reminder: Please confirm your upcoming appointment at Meridian General.',
            });
            setOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Prepare Reminder
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">Reminder Queue & History</span>
          <span className="font-mono tabular-nums text-slate-500">{filtered.length} reminders</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Patient</th>
                <th className="px-4 py-2.5">Channel</th>
                <th className="px-4 py-2.5">Scheduled</th>
                <th className="px-4 py-2.5">Message</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            {filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title="No reminders in this view"
                      description="Prepare a patient appointment reminder for staff review and approval."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{r.reminderId}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{r.patientName}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{r.channel}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {r.scheduledFor}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs truncate">{r.message}</td>
                    <td className="px-4 py-3">
                      <StatusLabel status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {r.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => transition(r.id, 'Approved', 'Approved Reminder')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200 bg-emerald-50 rounded hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve
                          </button>
                        )}
                        {r.status === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => transition(r.id, 'Sent', 'Dispatched Reminder')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#2563EB] border border-blue-200 bg-blue-50 rounded hover:bg-blue-100"
                          >
                            <Send className="w-3 h-3" /> Mark Sent
                          </button>
                        )}
                        {r.status === 'Failed' && (
                          <button
                            type="button"
                            onClick={() => transition(r.id, 'Pending', 'Queued Reminder Retry')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-amber-700 border border-amber-200 bg-amber-50 rounded hover:bg-amber-100"
                          >
                            <RotateCcw className="w-3 h-3" /> Retry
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

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Prepare appointment reminder"
        subtitle="Drafted reminders require staff approval before dispatch"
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
              <label className={labelClass}>Channel</label>
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value as ReminderChannel })}
                className={inputClass}
              >
                <option value="SMS">SMS</option>
                <option value="Email">Email</option>
                <option value="Phone">Phone</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Doctor (optional)</label>
              <input
                type="text"
                value={form.doctorName}
                onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Scheduled For</label>
              <input
                type="text"
                required
                minLength={4}
                value={form.scheduledFor}
                onChange={(e) => setForm({ ...form, scheduledFor: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Reminder Message</label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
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
              {saving ? 'Saving...' : 'Save Draft'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
