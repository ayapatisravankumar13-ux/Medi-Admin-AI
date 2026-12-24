import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HeartPulse,
  CalendarPlus,
  CalendarDays,
  User,
  LogOut,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Mail,
} from 'lucide-react';
import { sendEmailVerification } from 'firebase/auth';
import { useApp } from '../context/AppContext';
import {
  AvatarWithFallback,
  StatusLabel,
  ConfirmDialog,
  EmptyState,
  ToastContainer,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import {
  bookPatientAppointment,
  cancelPatientAppointment,
  savePatientSelfProfile,
} from '../services/dataService';
import {
  AppointmentRecord,
  PublicDoctorRecord,
  getTodayISO,
  offsetDateISO,
} from '../types/models';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
];

type PatientTab = 'book' | 'appointments' | 'profile';

export const PatientPortalPage: React.FC = () => {
  const {
    firebaseUser,
    profile,
    isPatient,
    publicDoctors,
    bookedSlots,
    patientAppointments,
    patientSelfProfile,
    refreshData,
    refreshPatientData,
    setActivePortal,
    logout,
    pushToast,
    toasts,
    dismissToast,
  } = useApp();

  const navigate = useNavigate();
  const [tab, setTab] = useState<PatientTab>('book');

  // Booking state
  const [specFilter, setSpecFilter] = useState('All');
  const [selectedDoctor, setSelectedDoctor] = useState<PublicDoctorRecord | null>(null);
  const [selectedDate, setSelectedDate] = useState(offsetDateISO(1));
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');
  const [booking, setBooking] = useState(false);

  // Cancel state
  const [cancelTarget, setCancelTarget] = useState<AppointmentRecord | null>(null);

  // Profile state
  const [profForm, setProfForm] = useState({
    fullName: patientSelfProfile?.fullName || profile?.displayName || '',
    email: patientSelfProfile?.email || profile?.email || '',
    phone: patientSelfProfile?.phone || '',
    dateOfBirth: patientSelfProfile?.dateOfBirth || '',
    insuranceProvider: patientSelfProfile?.insuranceProvider || '',
    policyNumber: patientSelfProfile?.policyNumber || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setSendingVerify(true);
    try {
      await sendEmailVerification(firebaseUser);
      pushToast('Verification email sent. Please check your inbox.');
    } catch {
      pushToast('Unable to send verification email right now. Please try again later.', 'error');
    } finally {
      setSendingVerify(false);
    }
  };

  useEffect(() => {
    setProfForm({
      fullName: patientSelfProfile?.fullName || profile?.displayName || '',
      email: patientSelfProfile?.email || profile?.email || '',
      phone: patientSelfProfile?.phone || '',
      dateOfBirth: patientSelfProfile?.dateOfBirth || '',
      insuranceProvider: patientSelfProfile?.insuranceProvider || '',
      policyNumber: patientSelfProfile?.policyNumber || '',
    });
  }, [patientSelfProfile, profile]);

  const specializations = useMemo(() => {
    const unique = new Set(publicDoctors.map((d) => d.specialization));
    return ['All', ...Array.from(unique)];
  }, [publicDoctors]);

  const filteredDoctors = useMemo(
    () =>
      publicDoctors.filter(
        (d) =>
          (specFilter === 'All' || d.specialization === specFilter) &&
          d.availabilityStatus !== 'On Leave'
      ),
    [publicDoctors, specFilter]
  );

  const activeDoctor = selectedDoctor || filteredDoctors[0] || null;

  const takenTimes = useMemo(() => {
    if (!activeDoctor || !selectedDate) return new Set<string>();
    const set = new Set<string>();
    for (const s of bookedSlots) {
      if (s.doctorDocId === activeDoctor.id && s.date === selectedDate) {
        set.add(s.time);
      }
    }
    return set;
  }, [bookedSlots, activeDoctor, selectedDate]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !activeDoctor || !selectedDate || !selectedTime) {
      pushToast('Please choose a doctor, date, and open time slot.', 'error');
      return;
    }
    if (takenTimes.has(selectedTime)) {
      pushToast('That time slot was just reserved. Please select another.', 'error');
      return;
    }
    setBooking(true);
    try {
      const rawName = (
        patientSelfProfile?.fullName || profile?.displayName || firebaseUser.displayName || 'Patient'
      ).trim();
      const displayName = rawName.length >= 2 ? rawName : 'Patient';
      await bookPatientAppointment(
        firebaseUser.uid,
        displayName,
        activeDoctor,
        selectedDate,
        selectedTime,
        reason
      );
      setReason('');
      setSelectedTime('');
      await refreshPatientData();
      pushToast(`Appointment requested with ${activeDoctor.fullName} on ${selectedDate} at ${selectedTime}`);
      setTab('appointments');
    } catch {
      pushToast('Unable to book appointment right now. Please try again.', 'error');
    } finally {
      setBooking(false);
    }
  };

  const handleCancelAppointment = async () => {
    if (!firebaseUser || !cancelTarget) return;
    try {
      await cancelPatientAppointment(
        firebaseUser.uid,
        patientSelfProfile?.fullName || profile?.displayName || 'Patient',
        cancelTarget
      );
      setCancelTarget(null);
      await refreshPatientData();
      pushToast('Appointment cancelled', 'info');
    } catch {
      pushToast('Could not cancel appointment.', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    if (!profForm.phone || profForm.phone.trim().length < 7) {
      pushToast('Please enter a valid phone number.', 'error');
      return;
    }
    if (!profForm.dateOfBirth) {
      pushToast('Please select your date of birth.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await savePatientSelfProfile(firebaseUser.uid, profForm);
      await refreshPatientData();
      pushToast('Patient profile saved');
    } catch {
      pushToast('Unable to save profile details.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const upcomingCount = patientAppointments.filter(
    (a) => a.status === 'Scheduled' || a.status === 'Pending'
  ).length;

  return (
    <div className="min-h-screen bg-[#F0F7FF] flex flex-col">
      {/* Light Sky-Blue Patient Top Header */}
      <header className="sticky top-0 z-20 h-16 bg-white border-b border-sky-100 px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0EA5E9] flex items-center justify-center shrink-0">
            <HeartPulse className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-[15px] text-slate-900 whitespace-nowrap truncate">
            Medi Admin AI · Patient Portal
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-1 bg-sky-50 p-1 rounded-lg border border-sky-100">
          {(
            [
              { id: 'book', label: 'Book Appointment', icon: CalendarPlus },
              { id: 'appointments', label: `My Appointments (${upcomingCount})`, icon: CalendarDays },
              { id: 'profile', label: 'My Profile', icon: User },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-white text-[#0284C7] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {profile && !isPatient && (
            <button
              type="button"
              onClick={() => {
                setActivePortal('admin');
                refreshData();
                navigate('/');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Admin Console
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <div className="md:hidden bg-white border-b border-sky-100 px-3 py-2 flex items-center gap-1 overflow-x-auto">
        {(
          [
            { id: 'book', label: 'Book' },
            { id: 'appointments', label: `Appointments (${upcomingCount})` },
            { id: 'profile', label: 'Profile' },
          ] as const
        ).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
              tab === id ? 'bg-sky-100 text-[#0369A1]' : 'text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Greeting */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Welcome, {patientSelfProfile?.fullName || profile?.displayName || 'Patient'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Schedule appointments with Meridian General specialists and manage upcoming visits.
            </p>
          </div>
        </div>

        {/* Non-blocking email verification reminder for email/password sign-ups */}
        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="bg-white border border-sky-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#0284C7] shrink-0" />
              <span>
                Please verify your email address (<strong>{firebaseUser.email}</strong>) when you
                have a moment. You can still book appointments right away.
              </span>
            </div>
            <button
              type="button"
              disabled={sendingVerify}
              onClick={handleResendVerification}
              className="px-3 py-1.5 text-xs font-medium text-[#0284C7] bg-sky-50 hover:bg-sky-100 rounded-lg whitespace-nowrap w-fit disabled:opacity-60"
            >
              {sendingVerify ? 'Sending...' : 'Resend Verification'}
            </button>
          </div>
        )}

        {/* BOOK APPOINTMENT TAB */}
        {tab === 'book' && (
          <form onSubmit={handleBook} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Step 1: Select Doctor */}
            <div className="lg:col-span-7 bg-white border border-sky-100 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900">1. Choose a doctor</h2>
                <select
                  value={specFilter}
                  onChange={(e) => {
                    setSpecFilter(e.target.value);
                    setSelectedDoctor(null);
                  }}
                  aria-label="Filter doctors by specialty"
                  className="px-3 py-1.5 text-xs bg-[#F0F7FF] border border-sky-200 rounded-lg text-slate-700"
                >
                  {specializations.map((s) => (
                    <option key={s} value={s}>
                      {s === 'All' ? 'All Specialties' : s}
                    </option>
                  ))}
                </select>
              </div>

              {filteredDoctors.length === 0 ? (
                <EmptyState
                  title="No doctors available in this specialty"
                  description="Choose another specialty or view All Specialties to see open physicians."
                  actionLabel="Show All Specialties"
                  onAction={() => {
                    setSpecFilter('All');
                    setSelectedDoctor(null);
                  }}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredDoctors.map((docItem) => {
                    const selected = activeDoctor?.id === docItem.id;
                    return (
                      <button
                        key={docItem.id}
                        type="button"
                        onClick={() => {
                          setSelectedDoctor(docItem);
                          setSelectedTime('');
                        }}
                        className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
                          selected
                            ? 'border-[#0284C7] bg-sky-50/70'
                            : 'border-slate-200 hover:border-sky-300 bg-white'
                        }`}
                      >
                        <AvatarWithFallback
                          src={docItem.avatarUrl}
                          name={docItem.fullName}
                          sizeClass="w-11 h-11 text-xs"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {docItem.fullName}
                          </p>
                          <p className="text-[11px] text-[#0284C7] font-medium">
                            {docItem.specialization}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 truncate">
                            {docItem.workingHours || 'Mon–Fri, 08:30–17:00'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2: Date, Time Slot & Confirm */}
            <div className="lg:col-span-5 bg-white border border-sky-100 rounded-2xl p-5 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900">2. Pick date &amp; open slot</h2>

              <div>
                <label className={labelClass}>Preferred Date</label>
                <input
                  type="date"
                  min={getTodayISO()}
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedTime('');
                  }}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-slate-700">Available Times</label>
                  <span className="text-[11px] text-slate-400">30-minute slots</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => {
                    const taken = takenTimes.has(slot);
                    const picked = selectedTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={taken}
                        onClick={() => setSelectedTime(slot)}
                        className={`py-2 text-xs font-mono tabular-nums rounded-lg border transition-colors ${
                          taken
                            ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                            : picked
                            ? 'bg-[#0284C7] text-white border-[#0284C7]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#0284C7]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className={labelClass}>Reason for Visit</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g., Routine check-in, follow-up consultation..."
                  className={inputClass}
                  maxLength={240}
                />
              </div>

              <button
                type="submit"
                disabled={booking || !activeDoctor || !selectedTime}
                className="w-full py-2.5 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                {booking ? 'Confirming Request...' : 'Confirm Appointment Request'}
              </button>
            </div>
          </form>
        )}

        {/* MY APPOINTMENTS TAB */}
        {tab === 'appointments' && (
          <div className="bg-white border border-sky-100 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">My Appointments</h2>
              <button
                type="button"
                onClick={() => setTab('book')}
                className="px-3 py-1.5 text-xs font-medium text-[#0284C7] bg-sky-50 hover:bg-sky-100 rounded-lg"
              >
                + Book New Visit
              </button>
            </div>
            {patientAppointments.length === 0 ? (
              <EmptyState
                title="No appointments booked yet"
                description="Choose a specialist and reserve an available time slot."
                actionLabel="Book Appointment"
                onAction={() => setTab('book')}
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {patientAppointments.map((a) => (
                  <div
                    key={a.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900">{a.doctorName}</span>
                        <span className="text-xs text-slate-500">· {a.specialization}</span>
                        <StatusLabel status={a.status} />
                      </div>
                      <p className="text-xs text-slate-600 font-mono tabular-nums inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {a.date} at {a.time} · {a.appointmentId}
                      </p>
                      {a.reason && <p className="text-xs text-slate-500">{a.reason}</p>}
                    </div>

                    {a.status !== 'Cancelled' && a.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(a)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg w-fit whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel Visit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY PROFILE TAB */}
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-sky-100 rounded-2xl p-6 max-w-2xl space-y-4"
          >
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Patient Contact &amp; Insurance Info</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stored privately and accessible only to you and authorized hospital administrators.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  required
                  value={profForm.fullName}
                  onChange={(e) => setProfForm({ ...profForm, fullName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  required
                  value={profForm.email}
                  onChange={(e) => setProfForm({ ...profForm, email: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="tel"
                  required
                  value={profForm.phone}
                  onChange={(e) => setProfForm({ ...profForm, phone: e.target.value })}
                  placeholder="+1 (555) 000-0000"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Date of Birth</label>
                <input
                  type="date"
                  required
                  value={profForm.dateOfBirth}
                  onChange={(e) => setProfForm({ ...profForm, dateOfBirth: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Insurance Provider (optional)</label>
                <input
                  type="text"
                  value={profForm.insuranceProvider}
                  onChange={(e) => setProfForm({ ...profForm, insuranceProvider: e.target.value })}
                  placeholder="e.g., Aetna Health"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Policy Number (optional)</label>
                <input
                  type="text"
                  value={profForm.policyNumber}
                  onChange={(e) => setProfForm({ ...profForm, policyNumber: e.target.value })}
                  placeholder="Optional policy ID"
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this appointment?"
        description={`Cancel your visit with ${cancelTarget?.doctorName} on ${cancelTarget?.date} at ${cancelTarget?.time}? The time slot will be released immediately.`}
        confirmLabel="Yes, Cancel"
        danger
        onConfirm={handleCancelAppointment}
        onCancel={() => setCancelTarget(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
