import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Calendar as CalendarIcon,
  List,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  ConfirmDialog,
  EmptyState,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import {
  createAppointment,
  updateAppointment,
  hasAppointmentConflict,
} from '../services/dataService';
import { AppointmentRecord, AppointmentStatus, getTodayISO } from '../types/models';

const TIME_SLOTS = [
  '08:30',
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
];

export const AppointmentsPage: React.FC = () => {
  const {
    appointments,
    patients,
    doctors,
    firebaseUser,
    profile,
    refreshData,
    pushToast,
  } = useApp();

  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table');
  const [statusFilter, setStatusFilter] = useState<'All' | AppointmentStatus>('All');
  const [bookOpen, setBookOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AppointmentRecord | null>(null);

  const [form, setForm] = useState({
    patientDocId: '',
    doctorDocId: '',
    date: getTodayISO(),
    time: '09:30',
    durationMinutes: 30,
    reason: '',
    status: 'Scheduled' as AppointmentStatus,
  });
  const [saving, setSaving] = useState(false);

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(getTodayISO());

  const filtered = useMemo(() => {
    return appointments.filter((a) => statusFilter === 'All' || a.status === statusFilter);
  }, [appointments, statusFilter]);

  const selectedDoctor = doctors.find((d) => d.id === form.doctorDocId);

  const liveConflict = useMemo(() => {
    if (!form.doctorDocId || !form.date || !form.time) return null;
    return hasAppointmentConflict(
      appointments,
      form.doctorDocId,
      form.date,
      form.time,
      form.durationMinutes,
      rescheduleTarget?.id
    );
  }, [appointments, form.doctorDocId, form.date, form.time, form.durationMinutes, rescheduleTarget?.id]);

  const openBook = (presetDate?: string) => {
    setRescheduleTarget(null);
    setForm({
      patientDocId: patients[0]?.id || '',
      doctorDocId: doctors.find((d) => d.availabilityStatus !== 'On Leave')?.id || doctors[0]?.id || '',
      date: presetDate || getTodayISO(),
      time: '10:00',
      durationMinutes: 30,
      reason: '',
      status: 'Scheduled',
    });
    setBookOpen(true);
  };

  const openReschedule = (appt: AppointmentRecord) => {
    setRescheduleTarget(appt);
    setForm({
      patientDocId: appt.patientDocId,
      doctorDocId: appt.doctorDocId,
      date: appt.date,
      time: appt.time,
      durationMinutes: appt.durationMinutes || 30,
      reason: appt.reason || '',
      status: 'Scheduled',
    });
    setBookOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    if (liveConflict) {
      pushToast('Conflict detected. Please select an open time slot.', 'error');
      return;
    }
    if (selectedDoctor?.availabilityStatus === 'On Leave') {
      pushToast(`${selectedDoctor.fullName} is currently on leave.`, 'error');
      return;
    }

    setSaving(true);
    try {
      if (rescheduleTarget) {
        await updateAppointment(
          firebaseUser.uid,
          profile.displayName,
          rescheduleTarget.id,
          {
            doctorDocId: form.doctorDocId,
            doctorName: selectedDoctor?.fullName || rescheduleTarget.doctorName,
            specialization: selectedDoctor?.specialization || rescheduleTarget.specialization,
            date: form.date,
            time: form.time,
            durationMinutes: form.durationMinutes,
            reason: form.reason,
            status: 'Scheduled',
          },
          'Rescheduled Appointment'
        );
        pushToast('Appointment rescheduled');
      } else {
        const patient = patients.find((p) => p.id === form.patientDocId);
        if (!patient || !selectedDoctor) {
          pushToast('Please select both a patient and doctor.', 'error');
          setSaving(false);
          return;
        }
        await createAppointment(firebaseUser.uid, profile.displayName, {
          appointmentId: `APT-${Math.floor(400 + Math.random() * 599)}`,
          patientDocId: patient.id,
          patientName: patient.fullName,
          doctorDocId: selectedDoctor.id,
          doctorName: selectedDoctor.fullName,
          specialization: selectedDoctor.specialization,
          date: form.date,
          time: form.time,
          durationMinutes: form.durationMinutes,
          reason: form.reason.trim() || 'Scheduled outpatient visit',
          status: form.status,
        });
        pushToast('Appointment booked without conflict');
      }
      setBookOpen(false);
      await refreshData();
    } catch {
      pushToast('Could not save appointment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (appt: AppointmentRecord, nextStatus: AppointmentStatus) => {
    if (!firebaseUser || !profile) return;
    try {
      await updateAppointment(
        firebaseUser.uid,
        profile.displayName,
        appt.id,
        { status: nextStatus },
        `Marked Appointment ${nextStatus}`
      );
      pushToast(`Appointment marked ${nextStatus}`);
      await refreshData();
    } catch {
      pushToast('Failed to update appointment status.', 'error');
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelTarget) return;
    await handleStatusChange(cancelTarget, 'Cancelled');
    setCancelTarget(null);
  };

  // Build calendar cells
  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calMonth]);

  const selectedDayAppts = useMemo(
    () => appointments.filter((a) => a.date === selectedDay),
    [appointments, selectedDay]
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Table / Calendar Toggle */}
          <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'calendar'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              Calendar View
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | AppointmentStatus)}
            aria-label="Filter appointments by status"
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="All">All statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => openBook()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Book Appointment
        </button>
      </div>

      {viewMode === 'table' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Appointment History & Schedule</span>
            <span className="font-mono tabular-nums text-slate-500">{filtered.length} visits</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Date & Time</th>
                  <th className="px-4 py-2.5">Patient</th>
                  <th className="px-4 py-2.5">Doctor</th>
                  <th className="px-4 py-2.5">Reason</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              {filtered.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={7}>
                      <EmptyState
                        title="No appointments found"
                        description="Schedule a visit with live doctor availability checking."
                        actionLabel="Book Appointment"
                        onAction={() => openBook()}
                      />
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {a.appointmentId}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-900 font-medium whitespace-nowrap">
                        {a.date} · {a.time}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {a.patientName}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {a.doctorName}
                        <span className="text-slate-400"> · {a.specialization}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{a.reason}</td>
                      <td className="px-4 py-3">
                        <StatusLabel status={a.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {a.status !== 'Cancelled' ? (
                          <div className="inline-flex items-center gap-1.5">
                            {a.status !== 'Completed' && (
                              <button
                                type="button"
                                onClick={() => handleStatusChange(a, 'Completed')}
                                title="Mark completed"
                                className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openReschedule(a)}
                              className="px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-50"
                            >
                              Reschedule
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancelTarget(a)}
                              title="Cancel appointment"
                              className="p-1.5 rounded-md text-red-700 hover:bg-red-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Closed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Calendar Grid */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900">
                {new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(calMonth)}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4 text-slate-600" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.iso) return <div key={idx} className="h-20 rounded-lg bg-slate-50/40" />;
                const count = appointments.filter(
                  (a) => a.date === cell.iso && a.status !== 'Cancelled'
                ).length;
                const isSelected = cell.iso === selectedDay;
                const isToday = cell.iso === getTodayISO();
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDay(cell.iso!)}
                    className={`h-20 p-2 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#2563EB] bg-blue-50/60'
                        : 'border-slate-100 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isToday ? 'font-bold text-[#2563EB]' : 'text-slate-700'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {count > 0 && (
                      <span className="text-[10px] font-medium text-[#1E3A8A] bg-blue-100/80 px-1.5 py-0.5 rounded w-fit font-mono tabular-nums">
                        {count} visit{count > 1 ? 's' : ''}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Day Agenda */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Agenda</h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums">{selectedDay}</p>
              </div>
              <button
                type="button"
                onClick={() => openBook(selectedDay)}
                className="px-3 py-1.5 text-xs font-medium text-[#2563EB] bg-blue-50 hover:bg-blue-100 rounded-lg"
              >
                + Book
              </button>
            </div>
            {selectedDayAppts.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No appointments scheduled for this day.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedDayAppts.map((a) => (
                  <div key={a.id} className="p-3 border border-slate-200 rounded-lg text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono tabular-nums font-semibold text-slate-900 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {a.time}
                      </span>
                      <StatusLabel status={a.status} />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{a.patientName}</p>
                      <p className="text-slate-500">{a.doctorName} · {a.specialization}</p>
                    </div>
                    {a.status !== 'Cancelled' && (
                      <div className="pt-1.5 border-t border-slate-100 flex items-center gap-1.5">
                        {a.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(a, 'Completed')}
                            className="px-2 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded"
                          >
                            Complete
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openReschedule(a)}
                          className="px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded"
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(a)}
                          className="px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 rounded ml-auto"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Book / Reschedule Modal */}
      <Modal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        title={rescheduleTarget ? 'Reschedule appointment' : 'Book appointment'}
        subtitle="Real-time doctor conflict and availability check enabled"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {!rescheduleTarget && (
            <div>
              <label className={labelClass}>Patient</label>
              <select
                value={form.patientDocId}
                onChange={(e) => setForm({ ...form, patientDocId: e.target.value })}
                className={inputClass}
                required
              >
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.patientId})
                  </option>
                ))}
              </select>
              {patients.length === 0 && (
                <p className="text-[11px] text-amber-700 mt-1">
                  No patients registered yet.{' '}
                  <Link to="/patients" onClick={() => setBookOpen(false)} className="underline font-medium">
                    Register a patient
                  </Link>{' '}
                  first.
                </p>
              )}
            </div>
          )}

          <div>
            <label className={labelClass}>Doctor</label>
            <select
              value={form.doctorDocId}
              onChange={(e) => setForm({ ...form, doctorDocId: e.target.value })}
              className={inputClass}
              required
            >
              <option value="">Select doctor...</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName} — {d.specialization} ({d.availabilityStatus})
                </option>
              ))}
            </select>
            {doctors.length === 0 && (
              <p className="text-[11px] text-amber-700 mt-1">
                No doctors added yet.{' '}
                <Link to="/doctors" onClick={() => setBookOpen(false)} className="underline font-medium">
                  Add a doctor
                </Link>{' '}
                first.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>Time</label>
              <select
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className={`${inputClass} font-mono`}
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Duration (min)</label>
              <select
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
                className={inputClass}
              >
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
              </select>
            </div>
          </div>

          {selectedDoctor?.availabilityStatus === 'On Leave' && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{selectedDoctor.fullName} is currently marked On Leave. Choose another physician.</span>
            </div>
          )}

          {liveConflict && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Slot conflict: {selectedDoctor?.fullName} already has an appointment with{' '}
                <strong>{liveConflict.patientName}</strong> at {liveConflict.time}.
              </span>
            </div>
          )}

          <div>
            <label className={labelClass}>Visit Purpose / Administrative Notes</label>
            <input
              type="text"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className={inputClass}
              placeholder="e.g., Routine follow-up check-in"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setBookOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || Boolean(liveConflict) || selectedDoctor?.availabilityStatus === 'On Leave'}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-50"
            >
              {saving ? 'Saving...' : rescheduleTarget ? 'Confirm Reschedule' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel appointment?"
        description={`Cancel ${cancelTarget?.patientName}'s visit with ${cancelTarget?.doctorName} on ${cancelTarget?.date} at ${cancelTarget?.time}?`}
        confirmLabel="Cancel Visit"
        danger
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};
