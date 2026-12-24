import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase/config';
import {
  ensureUserProfile,
  loadAllWorkspaceData,
  seedDemoHospitalData,
  syncDoctorsToPublicDirectory,
  listPublicDoctors,
  listBookedSlots,
  listPatientAppointments,
  getPatientSelfProfile,
} from '../services/dataService';
import {
  UserProfile,
  PatientRecord,
  DoctorRecord,
  AppointmentRecord,
  ReminderRecord,
  InsuranceRecord,
  InvoiceRecord,
  DocumentRecord,
  AiMessageRecord,
  ActivityLogRecord,
  WorkspaceSettingsRecord,
  PublicDoctorRecord,
  BookedSlotRecord,
  PatientSelfProfile,
  PortalType,
  offsetDateISO,
} from '../types/models';

const PORTAL_STORAGE_KEY = 'medi_admin_active_portal';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  route: string;
  severity: 'warning' | 'danger' | 'info';
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  activePortal: PortalType;
  setActivePortal: (portal: PortalType) => void;
  loadingData: boolean;
  patients: PatientRecord[];
  doctors: DoctorRecord[];
  appointments: AppointmentRecord[];
  reminders: ReminderRecord[];
  insuranceRecords: InsuranceRecord[];
  invoices: InvoiceRecord[];
  documents: DocumentRecord[];
  aiMessages: AiMessageRecord[];
  activityLogs: ActivityLogRecord[];
  settings: WorkspaceSettingsRecord | null;
  users: UserProfile[];
  // Patient portal datasets
  publicDoctors: PublicDoctorRecord[];
  bookedSlots: BookedSlotRecord[];
  patientAppointments: AppointmentRecord[];
  patientSelfProfile: PatientSelfProfile | null;
  notifications: NotificationItem[];
  toasts: ToastItem[];
  globalSearch: string;
  setGlobalSearch: (val: string) => void;
  loginWithGoogle: (portal: PortalType) => Promise<void>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  refreshPatientData: () => Promise<void>;
  loadDemoData: () => Promise<void>;
  pushToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  isAdmin: boolean;
  isPatient: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStoredPortal(): PortalType {
  try {
    const val = localStorage.getItem(PORTAL_STORAGE_KEY);
    return val === 'patient' ? 'patient' : 'admin';
  } catch {
    return 'admin';
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activePortal, setActivePortalState] = useState<PortalType>(readStoredPortal);
  const [loadingData, setLoadingData] = useState(false);

  // Admin / staff data
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [doctors, setDoctors] = useState<DoctorRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [insuranceRecords, setInsuranceRecords] = useState<InsuranceRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [aiMessages, setAiMessages] = useState<AiMessageRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettingsRecord | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);

  // Patient portal data
  const [publicDoctors, setPublicDoctors] = useState<PublicDoctorRecord[]>([]);
  const [bookedSlots, setBookedSlots] = useState<BookedSlotRecord[]>([]);
  const [patientAppointments, setPatientAppointments] = useState<AppointmentRecord[]>([]);
  const [patientSelfProfile, setPatientSelfProfile] = useState<PatientSelfProfile | null>(null);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [globalSearch, setGlobalSearch] = useState('');

  const setActivePortal = useCallback((portal: PortalType) => {
    setActivePortalState(portal);
    try {
      localStorage.setItem(PORTAL_STORAGE_KEY, portal);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const pushToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshPatientData = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    setLoadingData(true);
    try {
      const [docs, slots, appts, selfProf] = await Promise.all([
        listPublicDoctors(),
        listBookedSlots(),
        listPatientAppointments(user.uid),
        getPatientSelfProfile(
          user.uid,
          user.displayName || user.email?.split('@')[0] || 'Patient',
          user.email || ''
        ),
      ]);
      setPublicDoctors(docs);
      setBookedSlots(slots);
      setPatientAppointments(appts);
      setPatientSelfProfile(selfProf);
    } catch (error) {
      console.error(error);
      pushToast('Unable to load patient portal data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [pushToast]);

  const refreshData = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) return;
    setLoadingData(true);
    try {
      const portalPref = readStoredPortal();
      const userProfile = await ensureUserProfile(user, portalPref);
      setProfile(userProfile);

      if (userProfile.role === 'patient') {
        setActivePortal('patient');
        const [docs, slots, appts, selfProf] = await Promise.all([
          listPublicDoctors(),
          listBookedSlots(),
          listPatientAppointments(user.uid),
          getPatientSelfProfile(user.uid, userProfile.displayName, userProfile.email),
        ]);
        setPublicDoctors(docs);
        setBookedSlots(slots);
        setPatientAppointments(appts);
        setPatientSelfProfile(selfProf);
      } else {
        const [data, pubDocs, slots, patAppts, selfProf] = await Promise.all([
          loadAllWorkspaceData(user.uid, userProfile.role === 'admin'),
          listPublicDoctors(),
          listBookedSlots(),
          listPatientAppointments(user.uid),
          getPatientSelfProfile(user.uid, userProfile.displayName, userProfile.email),
        ]);
        setPatients(data.patients);
        setDoctors(data.doctors);
        setAppointments(data.appointments);
        setReminders(data.reminders);
        setInsuranceRecords(data.insuranceRecords);
        setInvoices(data.invoices);
        setDocuments(data.documents);
        setAiMessages(data.aiMessages);
        setActivityLogs(data.activityLogs);
        setSettings(data.settings);
        setUsers(data.users);
        setPublicDoctors(pubDocs);
        setBookedSlots(slots);
        setPatientAppointments(patAppts);
        setPatientSelfProfile(selfProf);

        // Keep public booking directory synchronized for patients
        if (data.doctors.length > 0) {
          syncDoctorsToPublicDirectory(user.uid, data.doctors);
        }
      }
    } catch (error) {
      console.error(error);
      pushToast('Unable to sync workspace records. Check permissions or connection.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [pushToast, setActivePortal]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const portalPref = readStoredPortal();
          const userProfile = await ensureUserProfile(user, portalPref);
          setProfile(userProfile);
          setLoadingData(true);

          if (userProfile.role === 'patient') {
            setActivePortal('patient');
            const [docs, slots, appts, selfProf] = await Promise.all([
              listPublicDoctors(),
              listBookedSlots(),
              listPatientAppointments(user.uid),
              getPatientSelfProfile(user.uid, userProfile.displayName, userProfile.email),
            ]);
            setPublicDoctors(docs);
            setBookedSlots(slots);
            setPatientAppointments(appts);
            setPatientSelfProfile(selfProf);
          } else {
            const [data, pubDocs, slots, patAppts, selfProf] = await Promise.all([
              loadAllWorkspaceData(user.uid, userProfile.role === 'admin'),
              listPublicDoctors(),
              listBookedSlots(),
              listPatientAppointments(user.uid),
              getPatientSelfProfile(user.uid, userProfile.displayName, userProfile.email),
            ]);
            setPatients(data.patients);
            setDoctors(data.doctors);
            setAppointments(data.appointments);
            setReminders(data.reminders);
            setInsuranceRecords(data.insuranceRecords);
            setInvoices(data.invoices);
            setDocuments(data.documents);
            setAiMessages(data.aiMessages);
            setActivityLogs(data.activityLogs);
            setSettings(data.settings);
            setUsers(data.users);
            setPublicDoctors(pubDocs);
            setBookedSlots(slots);
            setPatientAppointments(patAppts);
            setPatientSelfProfile(selfProf);

            if (data.doctors.length > 0) {
              syncDoctorsToPublicDirectory(user.uid, data.doctors);
            }
          }
        } catch (err) {
          console.error(err);
          pushToast('Could not initialize your profile or load data.', 'error');
        } finally {
          setLoadingData(false);
        }
      } else {
        setProfile(null);
        setPatients([]);
        setDoctors([]);
        setAppointments([]);
        setReminders([]);
        setInsuranceRecords([]);
        setInvoices([]);
        setDocuments([]);
        setAiMessages([]);
        setActivityLogs([]);
        setSettings(null);
        setUsers([]);
        setPublicDoctors([]);
        setBookedSlots([]);
        setPatientAppointments([]);
        setPatientSelfProfile(null);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [pushToast, setActivePortal]);

  const loginWithGoogle = useCallback(
    async (portal: PortalType) => {
      setActivePortal(portal);
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        const userProf = await ensureUserProfile(cred.user, portal);
        if (portal === 'admin' && userProf.role === 'patient') {
          setActivePortal('patient');
          pushToast(
            'This account is registered as a Patient. Redirecting to the Patient Portal.',
            'info'
          );
          return;
        }
        pushToast(
          portal === 'patient'
            ? 'Signed in to Medi Admin AI Patient Portal'
            : 'Signed in to Medi Admin AI Staff Console',
          'success'
        );
      } catch (error: unknown) {
        const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
        if (!msg.includes('popup-closed-by-user')) {
          pushToast(msg, 'error');
        }
      }
    },
    [pushToast, setActivePortal]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setGlobalSearch('');
    pushToast('Signed out safely', 'info');
  }, [pushToast]);

  const loadDemoData = useCallback(async () => {
    if (!firebaseUser || !profile) return;
    setLoadingData(true);
    try {
      await seedDemoHospitalData(firebaseUser.uid, profile.displayName);
      await refreshData();
      pushToast('Fictional hospital sample dataset loaded', 'success');
    } catch (err) {
      console.error(err);
      pushToast('Failed to load sample dataset', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, profile, refreshData, pushToast]);

  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    const soonDate = offsetDateISO(30);

    for (const r of reminders) {
      if (r.status === 'Failed') {
        items.push({
          id: `rem-fail-${r.id}`,
          title: 'Failed reminder delivery',
          description: `${r.channel} reminder to ${r.patientName} requires retry.`,
          route: '/reminders',
          severity: 'danger',
        });
      } else if (r.status === 'Pending') {
        items.push({
          id: `rem-pend-${r.id}`,
          title: 'Reminder awaiting approval',
          description: `${r.patientName} (${r.channel}) draft needs staff review.`,
          route: '/reminders',
          severity: 'info',
        });
      }
    }

    for (const ins of insuranceRecords) {
      if (ins.verificationStatus === 'Expired' || ins.expiryDate <= soonDate) {
        items.push({
          id: `ins-${ins.id}`,
          title: ins.verificationStatus === 'Expired' ? 'Expired insurance policy' : 'Policy expiring soon',
          description: `${ins.patientName} · ${ins.provider} (${ins.expiryDate})`,
          route: '/insurance',
          severity: ins.verificationStatus === 'Expired' ? 'danger' : 'warning',
        });
      }
    }

    for (const inv of invoices) {
      if (inv.status === 'Overdue' || inv.status === 'Inquiry Open') {
        items.push({
          id: `inv-${inv.id}`,
          title: inv.status === 'Overdue' ? 'Overdue invoice' : 'Open billing inquiry',
          description: `${inv.invoiceId} · ${inv.patientName}`,
          route: '/billing',
          severity: inv.status === 'Overdue' ? 'danger' : 'warning',
        });
      }
    }

    return items.slice(0, 8);
  }, [reminders, insuranceRecords, invoices]);

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    profile,
    activePortal,
    setActivePortal,
    loadingData,
    patients,
    doctors,
    appointments,
    reminders,
    insuranceRecords,
    invoices,
    documents,
    aiMessages,
    activityLogs,
    settings,
    users,
    publicDoctors,
    bookedSlots,
    patientAppointments,
    patientSelfProfile,
    notifications,
    toasts,
    globalSearch,
    setGlobalSearch,
    loginWithGoogle,
    logout,
    refreshData,
    refreshPatientData,
    loadDemoData,
    pushToast,
    dismissToast,
    isAdmin: profile?.role === 'admin',
    isPatient: profile?.role === 'patient',
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
