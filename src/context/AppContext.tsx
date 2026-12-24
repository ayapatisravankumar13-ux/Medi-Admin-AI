import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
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
  savePatientSelfProfile,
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
  MedicalHistoryRecord,
  MedicalReportRecord,
  PrescriptionRecord,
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
  medicalHistories: MedicalHistoryRecord[];
  medicalReports: MedicalReportRecord[];
  prescriptions: PrescriptionRecord[];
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
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    department?: string;
  }) => Promise<void>;
  loginPatientWithEmail: (email: string, password: string) => Promise<void>;
  signupPatientWithEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    dateOfBirth: string;
    insuranceProvider?: string;
    policyNumber?: string;
  }) => Promise<void>;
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
  const [medicalHistories, setMedicalHistories] = useState<MedicalHistoryRecord[]>([]);
  const [medicalReports, setMedicalReports] = useState<MedicalReportRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionRecord[]>([]);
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
        setMedicalHistories(data.medicalHistories);
        setMedicalReports(data.medicalReports);
        setPrescriptions(data.prescriptions);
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
            setMedicalHistories(data.medicalHistories);
            setMedicalReports(data.medicalReports);
            setPrescriptions(data.prescriptions);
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
        setMedicalHistories([]);
        setMedicalReports([]);
        setPrescriptions([]);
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
        const errCode = (error as { code?: string })?.code || '';
        const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
        if (errCode === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
          return;
        }
        if (errCode === 'auth/popup-blocked') {
          pushToast('Popup was blocked by your browser. Please allow popups for this site and try again.', 'error');
        } else if (errCode === 'auth/unauthorized-domain') {
          pushToast('This deployment domain is not yet authorized in Firebase Authentication settings.', 'error');
        } else if (errCode === 'auth/network-request-failed') {
          pushToast('Network error during sign-in. Check your connection and try again.', 'error');
        } else {
          pushToast(msg, 'error');
        }
      }
    },
    [pushToast, setActivePortal]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<void> => {
      setActivePortal('admin');
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const userProf = await ensureUserProfile(cred.user, 'admin');
        setProfile(userProf);
        if (userProf.role === 'patient') {
          setActivePortal('patient');
          pushToast('Signed in to Patient Portal.', 'info');
        } else {
          pushToast('Signed in to Medi Admin AI Workspace', 'success');
        }
      } catch (error: unknown) {
        const errCode = (error as { code?: string })?.code || '';
        let friendly = 'Unable to sign in. Please check your email and password.';
        if (errCode === 'auth/invalid-credential' || errCode === 'auth/wrong-password' || errCode === 'auth/user-not-found') {
          friendly = 'Invalid email or password. Need an account? Register below.';
        } else if (errCode === 'auth/too-many-requests') {
          friendly = 'Too many failed sign-in attempts. Please wait a moment and try again.';
        } else if (errCode === 'auth/operation-not-allowed') {
          friendly = 'Email/Password sign-in is not yet enabled in Firebase Authentication Console.';
        } else if (errCode === 'auth/network-request-failed') {
          friendly = 'Network error. Please check your internet connection.';
        } else if (errCode === 'auth/invalid-email') {
          friendly = 'Please enter a valid email address.';
        }
        pushToast(friendly, 'error');
        throw new Error(friendly);
      }
    },
    [pushToast, setActivePortal]
  );

  const signupWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      department?: string;
    }): Promise<void> => {
      setActivePortal('admin');
      try {
        const cleanName = input.fullName.trim();
        const cleanEmail = input.email.trim();
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
        const userProf = await ensureUserProfile(
          {
            uid: cred.user.uid,
            displayName: cleanName,
            email: cleanEmail,
            photoURL: '',
            emailVerified: cred.user.emailVerified,
          },
          'admin',
          input.department
        );
        setProfile(userProf);
        sendEmailVerification(cred.user).catch(() => undefined);
        pushToast('Account created! Welcome to Medi Admin AI.', 'success');
      } catch (error: unknown) {
        const errCode = (error as { code?: string })?.code || '';
        let friendly = 'Unable to create account right now.';
        if (errCode === 'auth/email-already-in-use') {
          friendly = 'An account with this email already exists. Please sign in instead.';
        } else if (errCode === 'auth/weak-password') {
          friendly = 'Password must be at least 6 characters long.';
        } else if (errCode === 'auth/invalid-email') {
          friendly = 'Please enter a valid email address.';
        } else if (errCode === 'auth/operation-not-allowed') {
          friendly = 'Email/Password registration is not yet enabled in Firebase Authentication Console.';
        } else if (errCode === 'auth/network-request-failed') {
          friendly = 'Network error. Please check your internet connection.';
        }
        pushToast(friendly, 'error');
        throw new Error(friendly);
      }
    },
    [pushToast, setActivePortal]
  );

  const loginPatientWithEmail = useCallback(
    async (email: string, password: string): Promise<void> => {
      setActivePortal('patient');
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        const userProf = await ensureUserProfile(cred.user, 'patient');
        setProfile(userProf);
        pushToast('Signed in to Medi Admin AI Patient Portal', 'success');
      } catch (error: unknown) {
        const errCode = (error as { code?: string })?.code || '';
        let friendly = 'Unable to sign in. Please check your email and password.';
        if (errCode === 'auth/invalid-credential' || errCode === 'auth/wrong-password' || errCode === 'auth/user-not-found') {
          friendly = 'Invalid email or password. New patient? Use Create an Account instead.';
        } else if (errCode === 'auth/too-many-requests') {
          friendly = 'Too many failed attempts. Please wait a moment and try again.';
        } else if (errCode === 'auth/operation-not-allowed') {
          friendly = 'Email/Password sign-in is not yet enabled in Firebase Authentication Console.';
        } else if (errCode === 'auth/network-request-failed') {
          friendly = 'Network error. Please check your internet connection.';
        } else if (errCode === 'auth/invalid-email') {
          friendly = 'Please enter a valid email address.';
        }
        pushToast(friendly, 'error');
        throw new Error(friendly);
      }
    },
    [pushToast, setActivePortal]
  );

  const signupPatientWithEmail = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      phone: string;
      dateOfBirth: string;
      insuranceProvider?: string;
      policyNumber?: string;
    }): Promise<void> => {
      setActivePortal('patient');
      try {
        const cleanName = input.fullName.trim();
        const cleanEmail = input.email.trim();
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
        const userProf = await ensureUserProfile(
          {
            uid: cred.user.uid,
            displayName: cleanName,
            email: cleanEmail,
            photoURL: '',
            emailVerified: cred.user.emailVerified,
          },
          'patient'
        );
        await savePatientSelfProfile(cred.user.uid, {
          fullName: cleanName,
          email: cleanEmail,
          phone: input.phone.trim(),
          dateOfBirth: input.dateOfBirth,
          insuranceProvider: input.insuranceProvider?.trim() || '',
          policyNumber: input.policyNumber?.trim() || '',
        });
        setProfile(userProf);
        setPatientSelfProfile({
          id: cred.user.uid,
          uid: cred.user.uid,
          fullName: cleanName,
          email: cleanEmail,
          phone: input.phone.trim(),
          dateOfBirth: input.dateOfBirth,
          insuranceProvider: input.insuranceProvider?.trim() || '',
          policyNumber: input.policyNumber?.trim() || '',
          updatedAt: null,
        });
        sendEmailVerification(cred.user).catch(() => undefined);
        pushToast('Patient account created! Check your inbox to verify your email.', 'success');
      } catch (error: unknown) {
        const errCode = (error as { code?: string })?.code || '';
        let friendly = 'Unable to create your patient account right now.';
        if (errCode === 'auth/email-already-in-use') {
          friendly = 'An account with this email already exists. Please use Patient Login instead.';
        } else if (errCode === 'auth/weak-password') {
          friendly = 'Password must be at least 6 characters long.';
        } else if (errCode === 'auth/invalid-email') {
          friendly = 'Please enter a valid email address.';
        } else if (errCode === 'auth/operation-not-allowed') {
          friendly = 'Email/Password sign-up is not yet enabled in Firebase Authentication Console.';
        } else if (errCode === 'auth/network-request-failed') {
          friendly = 'Network error. Please check your internet connection.';
        }
        pushToast(friendly, 'error');
        throw new Error(friendly);
      }
    },
    [pushToast, setActivePortal]
  );

  const logout = useCallback(async () => {
    setActivePortal('admin');
    await signOut(auth);
    setGlobalSearch('');
    pushToast('Signed out safely. Viewing public demo dashboard.', 'info');
  }, [pushToast, setActivePortal]);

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
    medicalHistories,
    medicalReports,
    prescriptions,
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
    loginWithEmail,
    signupWithEmail,
    loginPatientWithEmail,
    signupPatientWithEmail,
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
