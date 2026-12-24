import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  LOCAL_ADMIN_UID,
  getWorkspaceProfile,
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
  refreshData: () => Promise<void>;
  refreshPatientData: () => Promise<void>;
  loadDemoData: () => Promise<void>;
  pushToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  isAdmin: boolean;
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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activePortal, setActivePortalState] = useState<PortalType>(readStoredPortal);
  const [loadingData, setLoadingData] = useState(true);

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
    setLoadingData(true);
    try {
      const userProfile = await getWorkspaceProfile();
      const [docs, slots, appts, selfProf] = await Promise.all([
        listPublicDoctors(),
        listBookedSlots(),
        listPatientAppointments(LOCAL_ADMIN_UID),
        getPatientSelfProfile(LOCAL_ADMIN_UID, userProfile.displayName, userProfile.email),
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
    setLoadingData(true);
    try {
      const userProfile = await getWorkspaceProfile();
      setProfile(userProfile);

      const [data, pubDocs, slots, patAppts, selfProf] = await Promise.all([
        loadAllWorkspaceData(LOCAL_ADMIN_UID, true),
        listPublicDoctors(),
        listBookedSlots(),
        listPatientAppointments(LOCAL_ADMIN_UID),
        getPatientSelfProfile(LOCAL_ADMIN_UID, userProfile.displayName, userProfile.email),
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
        syncDoctorsToPublicDirectory(LOCAL_ADMIN_UID, data.doctors);
      }
    } catch (error) {
      console.error(error);
      pushToast('Unable to load workspace records.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [pushToast]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const loadDemoData = useCallback(async () => {
    setLoadingData(true);
    try {
      const actor = profile?.displayName || 'Dr. Alex Morgan';
      await seedDemoHospitalData(LOCAL_ADMIN_UID, actor);
      await refreshData();
      pushToast('Sample hospital dataset restored', 'success');
    } catch (err) {
      console.error(err);
      pushToast('Failed to restore sample dataset', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [profile?.displayName, refreshData, pushToast]);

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
    refreshData,
    refreshPatientData,
    loadDemoData,
    pushToast,
    dismissToast,
    isAdmin: true,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
