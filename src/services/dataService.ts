import {
  UserProfile,
  UserRole,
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
  AiMode,
  LocalTimestamp,
  generateSafeDocId,
  getTodayISO,
  offsetDateISO,
} from '../types/models';

export const DOCTOR_AVATARS = {
  cardiology: '/src/assets/images/doctor_cardiology_1798091044253.jpg',
  neurology: '/src/assets/images/doctor_neurology_1798091043292.jpg',
  pediatrics: '/src/assets/images/doctor_pediatrics_1798091044776.jpg',
  orthopedics: '/src/assets/images/doctor_orthopedics_1798091045633.jpg',
  admin: '/src/assets/images/admin_director_1798091043839.jpg',
  hero: '/src/assets/images/login_hospital_hero_1798091044073.jpg',
};

const WORKSPACE_STORAGE_KEY = 'medi_admin_local_workspace_v1';
export const LOCAL_ADMIN_UID = 'LOCAL_ADMIN';

function makeTimestamp(ms = Date.now()): LocalTimestamp {
  return { toMillis: () => ms };
}

function hydrateTimestamp(val: unknown): LocalTimestamp | null {
  if (!val) return null;
  if (typeof val === 'number') return makeTimestamp(val);
  if (typeof val === 'object' && val !== null) {
    const obj = val as { _ms?: number; toMillis?: () => number };
    if (typeof obj.toMillis === 'function') return makeTimestamp(obj.toMillis());
    if (typeof obj._ms === 'number') return makeTimestamp(obj._ms);
  }
  return makeTimestamp(Date.now());
}

function serializableTimestamp(ms = Date.now()): LocalTimestamp & { _ms: number } {
  return { _ms: ms, toMillis: () => ms };
}

function sanitizeStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

interface LocalWorkspaceStore {
  profile: UserProfile;
  users: UserProfile[];
  settings: WorkspaceSettingsRecord;
  patients: PatientRecord[];
  doctors: DoctorRecord[];
  publicDoctors: PublicDoctorRecord[];
  appointments: AppointmentRecord[];
  bookedSlots: BookedSlotRecord[];
  reminders: ReminderRecord[];
  insuranceRecords: InsuranceRecord[];
  invoices: InvoiceRecord[];
  documents: DocumentRecord[];
  medicalHistories: MedicalHistoryRecord[];
  medicalReports: MedicalReportRecord[];
  prescriptions: PrescriptionRecord[];
  aiMessages: AiMessageRecord[];
  activityLogs: ActivityLogRecord[];
  patientSelfProfile: PatientSelfProfile;
}

function buildSeedStore(actorName = 'Dr. Alex Morgan'): LocalWorkspaceStore {
  const today = getTodayISO();
  const baseMs = Date.now();
  const ts = (offsetSec = 0) => serializableTimestamp(baseMs - offsetSec * 1000);

  const doctors: DoctorRecord[] = [
    {
      id: 'DOC_SEED_201',
      ownerId: LOCAL_ADMIN_UID,
      doctorId: 'DOC-201',
      fullName: 'Dr. Evelyn Reed',
      specialization: 'Cardiology',
      phone: '+1 (555) 210-4410',
      email: 'evelyn.reed@meridianmed.org',
      availabilityStatus: 'Available',
      workingHours: 'Mon–Fri, 08:30–17:00',
      avatarUrl: DOCTOR_AVATARS.cardiology,
      createdAt: ts(500),
      updatedAt: ts(500),
    },
    {
      id: 'DOC_SEED_202',
      ownerId: LOCAL_ADMIN_UID,
      doctorId: 'DOC-202',
      fullName: 'Dr. Arjun Mehta',
      specialization: 'Neurology',
      phone: '+1 (555) 210-4422',
      email: 'arjun.mehta@meridianmed.org',
      availabilityStatus: 'Available',
      workingHours: 'Mon–Thu, 09:00–17:30',
      avatarUrl: DOCTOR_AVATARS.neurology,
      createdAt: ts(450),
      updatedAt: ts(450),
    },
    {
      id: 'DOC_SEED_203',
      ownerId: LOCAL_ADMIN_UID,
      doctorId: 'DOC-203',
      fullName: 'Dr. Sarah Lee',
      specialization: 'Pediatrics',
      phone: '+1 (555) 210-4435',
      email: 'sarah.lee@meridianmed.org',
      availabilityStatus: 'In Consultation',
      workingHours: 'Mon–Fri, 08:00–16:00',
      avatarUrl: DOCTOR_AVATARS.pediatrics,
      createdAt: ts(400),
      updatedAt: ts(400),
    },
    {
      id: 'DOC_SEED_204',
      ownerId: LOCAL_ADMIN_UID,
      doctorId: 'DOC-204',
      fullName: 'Dr. David Adams',
      specialization: 'Orthopedics',
      phone: '+1 (555) 210-4449',
      email: 'david.adams@meridianmed.org',
      availabilityStatus: 'Available',
      workingHours: 'Tue–Sat, 09:00–16:30',
      avatarUrl: DOCTOR_AVATARS.orthopedics,
      createdAt: ts(350),
      updatedAt: ts(350),
    },
    {
      id: 'DOC_SEED_205',
      ownerId: LOCAL_ADMIN_UID,
      doctorId: 'DOC-205',
      fullName: 'Dr. Hannah Brooks',
      specialization: 'Internal Medicine',
      phone: '+1 (555) 210-4461',
      email: 'hannah.brooks@meridianmed.org',
      availabilityStatus: 'On Leave',
      workingHours: 'Mon–Fri, 09:00–17:00',
      avatarUrl: '',
      createdAt: ts(300),
      updatedAt: ts(300),
    },
  ];

  const publicDoctors: PublicDoctorRecord[] = doctors.map((d) => ({
    id: d.id,
    ownerId: d.ownerId,
    doctorId: d.doctorId,
    fullName: d.fullName,
    specialization: d.specialization,
    availabilityStatus: d.availabilityStatus,
    workingHours: d.workingHours,
    avatarUrl: d.avatarUrl,
    updatedAt: ts(300),
  }));

  const patients: PatientRecord[] = [
    {
      id: 'PAT_SEED_1001',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1001',
      fullName: 'Olivia Bennett',
      phone: '+1 (555) 301-1182',
      email: 'olivia.bennett@example.org',
      dateOfBirth: '1988-04-14',
      registrationDate: offsetDateISO(-18),
      status: 'Active',
      insuranceStatus: 'Verified',
      notes: 'Prefers morning SMS reminders.',
      createdAt: ts(700),
      updatedAt: ts(700),
    },
    {
      id: 'PAT_SEED_1002',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1002',
      fullName: 'Marcus Chen',
      phone: '+1 (555) 301-2419',
      email: 'marcus.chen@example.org',
      dateOfBirth: '1976-11-02',
      registrationDate: offsetDateISO(-14),
      status: 'Active',
      insuranceStatus: 'Pending',
      notes: 'Insurance renewal PDF awaiting verification.',
      createdAt: ts(650),
      updatedAt: ts(650),
    },
    {
      id: 'PAT_SEED_1003',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1003',
      fullName: 'Priya Nair',
      phone: '+1 (555) 301-3390',
      email: 'priya.nair@example.org',
      dateOfBirth: '1993-07-21',
      registrationDate: offsetDateISO(-10),
      status: 'Active',
      insuranceStatus: 'Verified',
      notes: 'Annual executive wellness coordination.',
      createdAt: ts(600),
      updatedAt: ts(600),
    },
    {
      id: 'PAT_SEED_1004',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1004',
      fullName: 'Lucas Ramirez',
      phone: '+1 (555) 301-4520',
      email: 'lucas.ramirez@example.org',
      dateOfBirth: '1965-02-08',
      registrationDate: offsetDateISO(-7),
      status: 'Active',
      insuranceStatus: 'Expired',
      notes: 'Needs updated BlueCross card on file.',
      createdAt: ts(550),
      updatedAt: ts(550),
    },
    {
      id: 'PAT_SEED_1005',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1005',
      fullName: 'Sophia Patel',
      phone: '+1 (555) 301-5688',
      email: 'sophia.patel@example.org',
      dateOfBirth: '2018-09-12',
      registrationDate: offsetDateISO(-4),
      status: 'Active',
      insuranceStatus: 'Verified',
      notes: 'Guardian email: r.patel@example.org',
      createdAt: ts(500),
      updatedAt: ts(500),
    },
    {
      id: 'PAT_SEED_1006',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1006',
      fullName: 'Nathaniel Cole',
      phone: '+1 (555) 301-6704',
      email: 'nathan.cole@example.org',
      dateOfBirth: '1981-12-30',
      registrationDate: offsetDateISO(-2),
      status: 'Active',
      insuranceStatus: 'Verified',
      notes: 'Post-op scheduling follow-up.',
      createdAt: ts(450),
      updatedAt: ts(450),
    },
    {
      id: 'PAT_SEED_1007',
      ownerId: LOCAL_ADMIN_UID,
      patientId: 'PAT-1007',
      fullName: 'Grace Kim',
      phone: '+1 (555) 301-7891',
      email: 'grace.kim@example.org',
      dateOfBirth: '1990-06-19',
      registrationDate: today,
      status: 'Active',
      insuranceStatus: 'Pending',
      notes: 'New outpatient intake completed today.',
      createdAt: ts(400),
      updatedAt: ts(400),
    },
  ];

  const appointments: AppointmentRecord[] = [
    {
      id: 'APT_SEED_301',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-301',
      patientDocId: 'PAT_SEED_1001',
      patientName: 'Olivia Bennett',
      doctorDocId: 'DOC_SEED_201',
      doctorName: 'Dr. Evelyn Reed',
      specialization: 'Cardiology',
      date: today,
      time: '09:30',
      durationMinutes: 30,
      reason: 'Routine cardiology follow-up check-in',
      status: 'Completed',
      createdAt: ts(300),
      updatedAt: ts(300),
    },
    {
      id: 'APT_SEED_302',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-302',
      patientDocId: 'PAT_SEED_1002',
      patientName: 'Marcus Chen',
      doctorDocId: 'DOC_SEED_202',
      doctorName: 'Dr. Arjun Mehta',
      specialization: 'Neurology',
      date: today,
      time: '11:00',
      durationMinutes: 45,
      reason: 'Consultation review and intake packet',
      status: 'Scheduled',
      createdAt: ts(260),
      updatedAt: ts(260),
    },
    {
      id: 'APT_SEED_303',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-303',
      patientDocId: 'PAT_SEED_1005',
      patientName: 'Sophia Patel',
      doctorDocId: 'DOC_SEED_203',
      doctorName: 'Dr. Sarah Lee',
      specialization: 'Pediatrics',
      date: today,
      time: '13:30',
      durationMinutes: 30,
      reason: 'School wellness clearance paperwork',
      status: 'Scheduled',
      createdAt: ts(240),
      updatedAt: ts(240),
    },
    {
      id: 'APT_SEED_304',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-304',
      patientDocId: 'PAT_SEED_1006',
      patientName: 'Nathaniel Cole',
      doctorDocId: 'DOC_SEED_204',
      doctorName: 'Dr. David Adams',
      specialization: 'Orthopedics',
      date: today,
      time: '15:00',
      durationMinutes: 30,
      reason: 'Scheduling follow-up visit',
      status: 'Pending',
      createdAt: ts(220),
      updatedAt: ts(220),
    },
    {
      id: 'APT_SEED_305',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-305',
      patientDocId: 'PAT_SEED_1003',
      patientName: 'Priya Nair',
      doctorDocId: 'DOC_SEED_201',
      doctorName: 'Dr. Evelyn Reed',
      specialization: 'Cardiology',
      date: offsetDateISO(1),
      time: '10:00',
      durationMinutes: 30,
      reason: 'Preventive wellness screening',
      status: 'Scheduled',
      createdAt: ts(200),
      updatedAt: ts(200),
    },
    {
      id: 'APT_SEED_306',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-306',
      patientDocId: 'PAT_SEED_1004',
      patientName: 'Lucas Ramirez',
      doctorDocId: 'DOC_SEED_204',
      doctorName: 'Dr. David Adams',
      specialization: 'Orthopedics',
      date: offsetDateISO(-1),
      time: '14:00',
      durationMinutes: 30,
      reason: 'Insurance re-verification consult',
      status: 'Cancelled',
      createdAt: ts(180),
      updatedAt: ts(180),
    },
    {
      id: 'APT_SEED_307',
      ownerId: LOCAL_ADMIN_UID,
      appointmentId: 'APT-307',
      patientDocId: 'PAT_SEED_1007',
      patientName: 'Grace Kim',
      doctorDocId: 'DOC_SEED_202',
      doctorName: 'Dr. Arjun Mehta',
      specialization: 'Neurology',
      date: offsetDateISO(2),
      time: '09:00',
      durationMinutes: 30,
      reason: 'New patient administrative intake',
      status: 'Pending',
      createdAt: ts(160),
      updatedAt: ts(160),
    },
  ];

  const bookedSlots: BookedSlotRecord[] = appointments
    .filter((a) => a.status !== 'Cancelled')
    .map((a) => ({
      id: `SLOT_${a.id}`,
      doctorDocId: a.doctorDocId,
      date: a.date,
      time: a.time,
      durationMinutes: a.durationMinutes,
      bookedByUid: LOCAL_ADMIN_UID,
      appointmentDocId: a.id,
      updatedAt: ts(160),
    }));

  const reminders: ReminderRecord[] = [
    {
      id: 'REM_SEED_401',
      ownerId: LOCAL_ADMIN_UID,
      reminderId: 'REM-401',
      appointmentId: 'APT-302',
      patientName: 'Marcus Chen',
      doctorName: 'Dr. Arjun Mehta',
      channel: 'SMS',
      scheduledFor: `${today} 08:30`,
      message: 'Reminder: Your appointment with Dr. Arjun Mehta is scheduled today at 11:00 AM at Meridian General.',
      status: 'Sent',
      approvedBy: actorName,
      createdAt: ts(250),
      updatedAt: ts(250),
    },
    {
      id: 'REM_SEED_402',
      ownerId: LOCAL_ADMIN_UID,
      reminderId: 'REM-402',
      appointmentId: 'APT-303',
      patientName: 'Sophia Patel',
      doctorName: 'Dr. Sarah Lee',
      channel: 'Email',
      scheduledFor: `${today} 10:00`,
      message: 'Friendly reminder for Sophia Patel’s Pediatrics visit today at 1:30 PM. Please bring immunization records.',
      status: 'Pending',
      approvedBy: '',
      createdAt: ts(210),
      updatedAt: ts(210),
    },
    {
      id: 'REM_SEED_403',
      ownerId: LOCAL_ADMIN_UID,
      reminderId: 'REM-403',
      appointmentId: 'APT-305',
      patientName: 'Priya Nair',
      doctorName: 'Dr. Evelyn Reed',
      channel: 'SMS',
      scheduledFor: `${offsetDateISO(1)} 07:30`,
      message: 'Reminder: Cardiology check-in tomorrow at 10:00 AM with Dr. Evelyn Reed.',
      status: 'Approved',
      approvedBy: actorName,
      createdAt: ts(180),
      updatedAt: ts(180),
    },
    {
      id: 'REM_SEED_404',
      ownerId: LOCAL_ADMIN_UID,
      reminderId: 'REM-404',
      appointmentId: 'APT-306',
      patientName: 'Lucas Ramirez',
      doctorName: 'Dr. David Adams',
      channel: 'Phone',
      scheduledFor: `${offsetDateISO(-1)} 09:00`,
      message: 'Follow-up call to reschedule canceled Orthopedics visit and update insurance card.',
      status: 'Failed',
      approvedBy: actorName,
      createdAt: ts(140),
      updatedAt: ts(140),
    },
  ];

  const insuranceRecords: InsuranceRecord[] = [
    {
      id: 'INS_SEED_501',
      ownerId: LOCAL_ADMIN_UID,
      recordId: 'INS-501',
      patientName: 'Olivia Bennett',
      provider: 'Aetna Health',
      policyNumber: 'AET-88412-90',
      expiryDate: offsetDateISO(180),
      verificationStatus: 'Verified',
      documentName: 'aetna_card_bennett.pdf',
      coverageSummary: 'PPO Gold · Outpatient 80/20',
      notes: 'Verified for fiscal year.',
      createdAt: ts(300),
      updatedAt: ts(300),
    },
    {
      id: 'INS_SEED_502',
      ownerId: LOCAL_ADMIN_UID,
      recordId: 'INS-502',
      patientName: 'Marcus Chen',
      provider: 'UnitedHealthcare',
      policyNumber: 'UHC-55209-44',
      expiryDate: offsetDateISO(18),
      verificationStatus: 'Pending',
      documentName: 'uhc_front_chen.pdf',
      coverageSummary: 'Choice Plus · Renewal review',
      notes: 'Back of card scan pending upload.',
      createdAt: ts(260),
      updatedAt: ts(260),
    },
    {
      id: 'INS_SEED_503',
      ownerId: LOCAL_ADMIN_UID,
      recordId: 'INS-503',
      patientName: 'Lucas Ramirez',
      provider: 'BlueCross Shield',
      policyNumber: 'BCB-33108-12',
      expiryDate: offsetDateISO(-5),
      verificationStatus: 'Expired',
      documentName: 'bluecross_2025_ramirez.pdf',
      coverageSummary: 'HMO Standard',
      notes: 'Patient contacted for updated card.',
      createdAt: ts(220),
      updatedAt: ts(220),
    },
    {
      id: 'INS_SEED_504',
      ownerId: LOCAL_ADMIN_UID,
      recordId: 'INS-504',
      patientName: 'Grace Kim',
      provider: 'Cigna Care',
      policyNumber: 'CIG-77904-61',
      expiryDate: offsetDateISO(12),
      verificationStatus: 'Incomplete',
      documentName: 'cigna_intake_kim.pdf',
      coverageSummary: 'Open Access Plus',
      notes: 'Missing subscriber authorization signature.',
      createdAt: ts(180),
      updatedAt: ts(180),
    },
  ];

  const invoices: InvoiceRecord[] = [
    {
      id: 'INV_SEED_601',
      ownerId: LOCAL_ADMIN_UID,
      invoiceId: 'INV-601',
      patientName: 'Olivia Bennett',
      serviceDescription: 'Cardiology Outpatient Consultation',
      amount: 320,
      paidAmount: 320,
      balanceDue: 0,
      dueDate: offsetDateISO(-5),
      status: 'Paid',
      inquiryNotes: '',
      createdAt: ts(300),
      updatedAt: ts(300),
    },
    {
      id: 'INV_SEED_602',
      ownerId: LOCAL_ADMIN_UID,
      invoiceId: 'INV-602',
      patientName: 'Marcus Chen',
      serviceDescription: 'Neurology Diagnostic Admin Coordination',
      amount: 540,
      paidAmount: 200,
      balanceDue: 340,
      dueDate: offsetDateISO(10),
      status: 'Pending',
      inquiryNotes: '',
      createdAt: ts(260),
      updatedAt: ts(260),
    },
    {
      id: 'INV_SEED_603',
      ownerId: LOCAL_ADMIN_UID,
      invoiceId: 'INV-603',
      patientName: 'Lucas Ramirez',
      serviceDescription: 'Orthopedic Facility Assessment Fee',
      amount: 410,
      paidAmount: 0,
      balanceDue: 410,
      dueDate: offsetDateISO(-12),
      status: 'Overdue',
      inquiryNotes: 'Second statement mailed.',
      createdAt: ts(220),
      updatedAt: ts(220),
    },
    {
      id: 'INV_SEED_604',
      ownerId: LOCAL_ADMIN_UID,
      invoiceId: 'INV-604',
      patientName: 'Priya Nair',
      serviceDescription: 'Preventive Wellness Administrative Panel',
      amount: 280,
      paidAmount: 100,
      balanceDue: 180,
      dueDate: offsetDateISO(6),
      status: 'Inquiry Open',
      inquiryNotes: 'Patient requested itemized insurance co-pay breakdown.',
      createdAt: ts(180),
      updatedAt: ts(180),
    },
    {
      id: 'INV_SEED_605',
      ownerId: LOCAL_ADMIN_UID,
      invoiceId: 'INV-605',
      patientName: 'Nathaniel Cole',
      serviceDescription: 'Post-Procedure Follow-up Coordination',
      amount: 625,
      paidAmount: 625,
      balanceDue: 0,
      dueDate: offsetDateISO(-2),
      status: 'Paid',
      inquiryNotes: '',
      createdAt: ts(140),
      updatedAt: ts(140),
    },
  ];

  const documents: DocumentRecord[] = [
    {
      id: 'DOCM_SEED_701',
      ownerId: LOCAL_ADMIN_UID,
      documentId: 'DOC-701',
      title: 'Patient Intake & Consent Packet',
      category: 'Patient',
      relatedPatientName: 'Grace Kim',
      fileName: 'grace_kim_intake_2026.pdf',
      mimeType: 'application/pdf',
      sizeLabel: '420 KB',
      status: 'Pending Review',
      uploadedBy: actorName,
      notes: 'Awaiting front-desk review.',
      createdAt: ts(260),
      updatedAt: ts(260),
    },
    {
      id: 'DOCM_SEED_702',
      ownerId: LOCAL_ADMIN_UID,
      documentId: 'DOC-702',
      title: 'Aetna PPO Verification Letter',
      category: 'Insurance',
      relatedPatientName: 'Olivia Bennett',
      fileName: 'aetna_verification_bennett.pdf',
      mimeType: 'application/pdf',
      sizeLabel: '285 KB',
      status: 'Verified',
      uploadedBy: actorName,
      notes: 'Matched to policy AET-88412-90.',
      createdAt: ts(220),
      updatedAt: ts(220),
    },
    {
      id: 'DOCM_SEED_703',
      ownerId: LOCAL_ADMIN_UID,
      documentId: 'DOC-703',
      title: 'Itemized Co-Pay Statement',
      category: 'Billing',
      relatedPatientName: 'Priya Nair',
      fileName: 'invoice_604_breakdown.pdf',
      mimeType: 'application/pdf',
      sizeLabel: '190 KB',
      status: 'Pending Review',
      uploadedBy: actorName,
      notes: 'Prepared for open billing inquiry.',
      createdAt: ts(180),
      updatedAt: ts(180),
    },
    {
      id: 'DOCM_SEED_704',
      ownerId: LOCAL_ADMIN_UID,
      documentId: 'DOC-704',
      title: 'Outpatient Scheduling Policy Guide',
      category: 'Administrative',
      relatedPatientName: 'Hospital Operations',
      fileName: 'meridian_scheduling_sop_v3.pdf',
      mimeType: 'application/pdf',
      sizeLabel: '1.1 MB',
      status: 'Verified',
      uploadedBy: actorName,
      notes: 'Approved operations reference.',
      createdAt: ts(140),
      updatedAt: ts(140),
    },
  ];

  const medicalHistories: MedicalHistoryRecord[] = [
    {
      id: 'HIS_SEED_801',
      ownerId: LOCAL_ADMIN_UID,
      historyId: 'HIS-801',
      patientDocId: 'PAT_SEED_1001',
      patientName: 'Olivia Bennett',
      bloodGroup: 'O+',
      allergies: 'Penicillin (mild rash)',
      chronicConditions: 'Mild seasonal asthma',
      pastSurgeries: 'Appendectomy (2014)',
      familyHistory: 'Hypertension (paternal)',
      clinicalNotes: 'Routine annual spirometry stable.',
      recordedDate: offsetDateISO(-18),
      recordedBy: 'Dr. Evelyn Reed',
      createdAt: ts(240),
      updatedAt: ts(240),
    },
    {
      id: 'HIS_SEED_802',
      ownerId: LOCAL_ADMIN_UID,
      historyId: 'HIS-802',
      patientDocId: 'PAT_SEED_1002',
      patientName: 'Marcus Chen',
      bloodGroup: 'A+',
      allergies: 'None reported',
      chronicConditions: 'Migraine with aura',
      pastSurgeries: 'None',
      familyHistory: 'Type 2 Diabetes (maternal)',
      clinicalNotes: 'Tracking frequency in outpatient neurology clinic.',
      recordedDate: offsetDateISO(-14),
      recordedBy: 'Dr. Arjun Mehta',
      createdAt: ts(200),
      updatedAt: ts(200),
    },
    {
      id: 'HIS_SEED_803',
      ownerId: LOCAL_ADMIN_UID,
      historyId: 'HIS-803',
      patientDocId: 'PAT_SEED_1006',
      patientName: 'Nathaniel Cole',
      bloodGroup: 'B+',
      allergies: 'Sulfa drugs',
      chronicConditions: 'Osteoarthritis (right knee)',
      pastSurgeries: 'Arthroscopic meniscus repair (2025)',
      familyHistory: 'Coronary artery disease',
      clinicalNotes: 'Completed physical therapy Phase II.',
      recordedDate: offsetDateISO(-2),
      recordedBy: 'Dr. David Adams',
      createdAt: ts(160),
      updatedAt: ts(160),
    },
  ];

  const medicalReports: MedicalReportRecord[] = [
    {
      id: 'REP_SEED_901',
      ownerId: LOCAL_ADMIN_UID,
      reportId: 'REP-901',
      patientDocId: 'PAT_SEED_1001',
      patientName: 'Olivia Bennett',
      doctorName: 'Dr. Evelyn Reed',
      reportType: 'Cardiology ECG',
      title: '12-Lead Resting ECG & Lipid Profile',
      reportDate: offsetDateISO(-3),
      summary: 'Normal sinus rhythm (68 bpm). Total cholesterol and LDL within optimal outpatient range.',
      fileName: 'bennett_ecg_lipid_panel.pdf',
      status: 'Finalized',
      createdAt: ts(240),
      updatedAt: ts(240),
    },
    {
      id: 'REP_SEED_902',
      ownerId: LOCAL_ADMIN_UID,
      reportId: 'REP-902',
      patientDocId: 'PAT_SEED_1002',
      patientName: 'Marcus Chen',
      doctorName: 'Dr. Arjun Mehta',
      reportType: 'Radiology / Imaging',
      title: 'Cranial MRI Outpatient Screening',
      reportDate: offsetDateISO(-1),
      summary: 'No acute intracranial abnormality identified. Radiology review signed off for follow-up.',
      fileName: 'chen_mri_neurology.pdf',
      status: 'Finalized',
      createdAt: ts(200),
      updatedAt: ts(200),
    },
    {
      id: 'REP_SEED_903',
      ownerId: LOCAL_ADMIN_UID,
      reportId: 'REP-903',
      patientDocId: 'PAT_SEED_1007',
      patientName: 'Grace Kim',
      doctorName: 'Dr. Arjun Mehta',
      reportType: 'Lab Panel',
      title: 'Comprehensive Metabolic & CBC Panel',
      reportDate: today,
      summary: 'Baseline outpatient lab intake awaiting final physician sign-off.',
      fileName: 'kim_cbc_metabolic.pdf',
      status: 'Pending Review',
      createdAt: ts(140),
      updatedAt: ts(140),
    },
  ];

  const prescriptions: PrescriptionRecord[] = [
    {
      id: 'RX_SEED_951',
      ownerId: LOCAL_ADMIN_UID,
      prescriptionId: 'RX-951',
      patientDocId: 'PAT_SEED_1001',
      patientName: 'Olivia Bennett',
      doctorName: 'Dr. Evelyn Reed',
      medicationName: 'Albuterol Sulfate HFA',
      dosage: '90 mcg/actuation',
      frequency: '2 puffs every 6 hours as needed',
      prescribedDate: offsetDateISO(-10),
      refillsRemaining: 3,
      status: 'Active',
      instructions: 'Use prior to exercise or shortness of breath.',
      createdAt: ts(240),
      updatedAt: ts(240),
    },
    {
      id: 'RX_SEED_952',
      ownerId: LOCAL_ADMIN_UID,
      prescriptionId: 'RX-952',
      patientDocId: 'PAT_SEED_1002',
      patientName: 'Marcus Chen',
      doctorName: 'Dr. Arjun Mehta',
      medicationName: 'Sumatriptan Succinate',
      dosage: '50 mg tablet',
      frequency: 'At migraine onset (max 200 mg/24h)',
      prescribedDate: offsetDateISO(-6),
      refillsRemaining: 2,
      status: 'Active',
      instructions: 'Take with water at earliest onset of aura.',
      createdAt: ts(200),
      updatedAt: ts(200),
    },
    {
      id: 'RX_SEED_953',
      ownerId: LOCAL_ADMIN_UID,
      prescriptionId: 'RX-953',
      patientDocId: 'PAT_SEED_1006',
      patientName: 'Nathaniel Cole',
      doctorName: 'Dr. David Adams',
      medicationName: 'Naproxen Sodium',
      dosage: '220 mg tablet',
      frequency: 'Every 12 hours with food',
      prescribedDate: offsetDateISO(-2),
      refillsRemaining: 1,
      status: 'Active',
      instructions: 'Short-term post-op joint comfort regimen.',
      createdAt: ts(160),
      updatedAt: ts(160),
    },
  ];

  const activityLogs: ActivityLogRecord[] = [
    {
      id: 'LOG_SEED_001',
      ownerId: LOCAL_ADMIN_UID,
      actorName,
      action: 'Loaded Sample Hospital Dataset',
      entityType: 'Workspace',
      entityId: 'DEMO',
      source: 'Manual',
      details: 'Initialized 7 patients, 5 doctors, 7 appointments, 4 reminders, 4 insurance policies, 5 invoices, and 4 documents.',
      createdAt: ts(100),
    },
    {
      id: 'LOG_SEED_002',
      ownerId: LOCAL_ADMIN_UID,
      actorName: 'Dr. Evelyn Reed',
      action: 'Finalized Diagnostic Report',
      entityType: 'MedicalReport',
      entityId: 'REP-901',
      source: 'Manual',
      details: '12-Lead Resting ECG & Lipid Profile for Olivia Bennett marked Finalized.',
      createdAt: ts(80),
    },
    {
      id: 'LOG_SEED_003',
      ownerId: LOCAL_ADMIN_UID,
      actorName,
      action: 'Approved Appointment Reminder',
      entityType: 'Reminder',
      entityId: 'REM-403',
      source: 'AI Approved',
      details: 'Queued SMS confirmation for Priya Nair with Dr. Evelyn Reed.',
      createdAt: ts(60),
    },
  ];

  const profile: UserProfile = {
    id: LOCAL_ADMIN_UID,
    uid: LOCAL_ADMIN_UID,
    displayName: actorName,
    email: 'admin@meridianmed.org',
    photoURL: DOCTOR_AVATARS.admin,
    role: 'admin',
    department: 'Executive Operations',
    active: true,
    createdAt: ts(1000),
    updatedAt: ts(1000),
  };

  const settings: WorkspaceSettingsRecord = {
    ownerId: LOCAL_ADMIN_UID,
    apiBaseUrl: 'http://127.0.0.1:8000',
    aiMode: 'gemini_proxy',
    demoSeeded: true,
    facilityName: 'Meridian General Medical Center',
    updatedAt: ts(1000),
  };

  const patientSelfProfile: PatientSelfProfile = {
    id: LOCAL_ADMIN_UID,
    uid: LOCAL_ADMIN_UID,
    fullName: 'Olivia Bennett',
    email: 'olivia.bennett@example.org',
    phone: '+1 (555) 301-1182',
    dateOfBirth: '1988-04-14',
    insuranceProvider: 'Aetna Health',
    policyNumber: 'AET-88412-90',
    updatedAt: ts(500),
  };

  return {
    profile,
    users: [profile],
    settings,
    patients,
    doctors,
    publicDoctors,
    appointments,
    bookedSlots,
    reminders,
    insuranceRecords,
    invoices,
    documents,
    medicalHistories,
    medicalReports,
    prescriptions,
    aiMessages: [],
    activityLogs,
    patientSelfProfile,
  };
}

let inMemoryFallback: LocalWorkspaceStore | null = null;

function hydrateStore(raw: LocalWorkspaceStore): LocalWorkspaceStore {
  const fixTs = <T extends { createdAt?: unknown; updatedAt?: unknown }>(item: T): T => ({
    ...item,
    ...(item.createdAt !== undefined ? { createdAt: hydrateTimestamp(item.createdAt) } : {}),
    ...(item.updatedAt !== undefined ? { updatedAt: hydrateTimestamp(item.updatedAt) } : {}),
  });

  return {
    ...raw,
    profile: fixTs(raw.profile),
    users: (raw.users || [raw.profile]).map(fixTs),
    settings: fixTs(raw.settings),
    patients: (raw.patients || []).map(fixTs),
    doctors: (raw.doctors || []).map(fixTs),
    publicDoctors: (raw.publicDoctors || []).map(fixTs),
    appointments: (raw.appointments || []).map(fixTs),
    bookedSlots: (raw.bookedSlots || []).map(fixTs),
    reminders: (raw.reminders || []).map(fixTs),
    insuranceRecords: (raw.insuranceRecords || []).map(fixTs),
    invoices: (raw.invoices || []).map(fixTs),
    documents: (raw.documents || []).map(fixTs),
    medicalHistories: (raw.medicalHistories || []).map(fixTs),
    medicalReports: (raw.medicalReports || []).map(fixTs),
    prescriptions: (raw.prescriptions || []).map(fixTs),
    aiMessages: (raw.aiMessages || []).map(fixTs),
    activityLogs: (raw.activityLogs || []).map(fixTs),
    patientSelfProfile: fixTs(raw.patientSelfProfile),
  };
}

function readStore(): LocalWorkspaceStore {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalWorkspaceStore;
      return hydrateStore(parsed);
    }
  } catch {
    // Fallback to in-memory store if localStorage is unavailable
    if (inMemoryFallback) return hydrateStore(inMemoryFallback);
  }
  const seeded = buildSeedStore();
  writeStore(seeded);
  return hydrateStore(seeded);
}

function writeStore(store: LocalWorkspaceStore): void {
  inMemoryFallback = store;
  try {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export async function getWorkspaceProfile(): Promise<UserProfile> {
  return readStore().profile;
}

export async function getWorkspaceSettings(_uid: string): Promise<WorkspaceSettingsRecord> {
  return readStore().settings;
}

export async function updateWorkspaceSettings(
  _uid: string,
  updates: Partial<Pick<WorkspaceSettingsRecord, 'apiBaseUrl' | 'aiMode' | 'facilityName' | 'demoSeeded'>>
): Promise<void> {
  const store = readStore();
  store.settings = {
    ...store.settings,
    ...updates,
    updatedAt: serializableTimestamp(),
  };
  writeStore(store);
}

export async function updateUserProfileDetails(
  _uid: string,
  updates: { displayName: string; department: string; photoURL?: string }
): Promise<void> {
  const store = readStore();
  store.profile = {
    ...store.profile,
    displayName: sanitizeStr(updates.displayName, 120),
    department: sanitizeStr(updates.department, 80),
    ...(updates.photoURL ? { photoURL: sanitizeStr(updates.photoURL, 500) } : {}),
    updatedAt: serializableTimestamp(),
  };
  store.users = [store.profile];
  writeStore(store);
}

export async function updateUserRoleByAdmin(
  _targetUid: string,
  role: UserRole,
  active: boolean
): Promise<void> {
  const store = readStore();
  store.profile = {
    ...store.profile,
    role,
    active,
    updatedAt: serializableTimestamp(),
  };
  store.users = [store.profile];
  writeStore(store);
}

export async function loadAllWorkspaceData(_uid: string, _isAdmin = true) {
  const store = readStore();
  const sortByCreated = <T extends { createdAt?: { toMillis?: () => number } | null }>(arr: T[]) =>
    [...arr].sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

  return {
    patients: sortByCreated(store.patients),
    doctors: sortByCreated(store.doctors),
    appointments: [...store.appointments].sort((a, b) =>
      `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)
    ),
    reminders: sortByCreated(store.reminders),
    insuranceRecords: sortByCreated(store.insuranceRecords),
    invoices: sortByCreated(store.invoices),
    documents: sortByCreated(store.documents),
    medicalHistories: sortByCreated(store.medicalHistories),
    medicalReports: sortByCreated(store.medicalReports),
    prescriptions: sortByCreated(store.prescriptions),
    aiMessages: [...store.aiMessages].sort(
      (a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)
    ),
    activityLogs: sortByCreated(store.activityLogs),
    settings: store.settings,
    users: store.users,
  };
}

function appendActivityLog(
  store: LocalWorkspaceStore,
  uid: string,
  actorName: string,
  action: string,
  entityType: string,
  details: string,
  source: 'Manual' | 'AI Approved' = 'Manual',
  entityId?: string
): void {
  const id = generateSafeDocId('LOG');
  store.activityLogs.unshift({
    id,
    ownerId: uid,
    actorName: sanitizeStr(actorName, 120),
    action: sanitizeStr(action, 120),
    entityType: sanitizeStr(entityType, 40),
    ...(entityId ? { entityId: sanitizeStr(entityId, 64) } : {}),
    source,
    details: sanitizeStr(details, 400),
    createdAt: serializableTimestamp(),
  });
}

export async function logActivity(
  uid: string,
  actorName: string,
  action: string,
  entityType: string,
  details: string,
  source: 'Manual' | 'AI Approved' = 'Manual',
  entityId?: string
): Promise<void> {
  const store = readStore();
  appendActivityLog(store, uid, actorName, action, entityType, details, source, entityId);
  writeStore(store);
}

// Patients
export async function createPatient(
  uid: string,
  actorName: string,
  input: Omit<PatientRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('PAT');
  const now = serializableTimestamp();
  store.patients.unshift({
    id,
    ownerId: uid,
    patientId: sanitizeStr(input.patientId, 32).toUpperCase(),
    fullName: sanitizeStr(input.fullName, 120),
    phone: sanitizeStr(input.phone, 32),
    email: sanitizeStr(input.email, 180),
    dateOfBirth: sanitizeStr(input.dateOfBirth, 10),
    registrationDate: sanitizeStr(input.registrationDate, 10),
    status: input.status,
    insuranceStatus: input.insuranceStatus ?? 'Pending',
    notes: sanitizeStr(input.notes, 600),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Registered Patient',
    'Patient',
    `Added ${input.fullName} (${input.patientId})`,
    source,
    input.patientId
  );
  writeStore(store);
  return id;
}

export async function updatePatient(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Omit<PatientRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const store = readStore();
  store.patients = store.patients.map((p) =>
    p.id === docId
      ? {
          ...p,
          ...(updates.patientId ? { patientId: sanitizeStr(updates.patientId, 32).toUpperCase() } : {}),
          ...(updates.fullName ? { fullName: sanitizeStr(updates.fullName, 120) } : {}),
          ...(updates.phone ? { phone: sanitizeStr(updates.phone, 32) } : {}),
          ...(updates.email ? { email: sanitizeStr(updates.email, 180) } : {}),
          ...(updates.dateOfBirth ? { dateOfBirth: sanitizeStr(updates.dateOfBirth, 10) } : {}),
          ...(updates.registrationDate ? { registrationDate: sanitizeStr(updates.registrationDate, 10) } : {}),
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.insuranceStatus ? { insuranceStatus: updates.insuranceStatus } : {}),
          ...(updates.notes !== undefined ? { notes: sanitizeStr(updates.notes, 600) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : p
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Patient',
    'Patient',
    `Updated record ${updates.fullName || docId}`,
    'Manual',
    updates.patientId || docId
  );
  writeStore(store);
}

export async function deletePatient(
  uid: string,
  actorName: string,
  docId: string,
  name: string
): Promise<void> {
  const store = readStore();
  store.patients = store.patients.filter((p) => p.id !== docId);
  appendActivityLog(
    store,
    uid,
    actorName,
    'Deleted Patient',
    'Patient',
    `Removed patient record ${name}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Doctors
export async function createDoctor(
  uid: string,
  actorName: string,
  input: Omit<DoctorRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('DOC');
  const now = serializableTimestamp();
  const docItem: DoctorRecord = {
    id,
    ownerId: uid,
    doctorId: sanitizeStr(input.doctorId, 32).toUpperCase(),
    fullName: sanitizeStr(input.fullName, 120),
    specialization: sanitizeStr(input.specialization, 80),
    phone: sanitizeStr(input.phone, 32),
    email: sanitizeStr(input.email, 180),
    availabilityStatus: input.availabilityStatus,
    workingHours: sanitizeStr(input.workingHours || 'Mon–Fri, 08:30–17:00', 80),
    avatarUrl: sanitizeStr(input.avatarUrl || '', 500),
    createdAt: now,
    updatedAt: now,
  };
  store.doctors.unshift(docItem);
  store.publicDoctors.unshift({
    id,
    ownerId: uid,
    doctorId: docItem.doctorId,
    fullName: docItem.fullName,
    specialization: docItem.specialization,
    availabilityStatus: docItem.availabilityStatus,
    workingHours: docItem.workingHours,
    avatarUrl: docItem.avatarUrl,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Added Doctor',
    'Doctor',
    `Added ${input.fullName} (${input.specialization})`,
    'Manual',
    input.doctorId
  );
  writeStore(store);
  return id;
}

export async function updateDoctor(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Omit<DoctorRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const store = readStore();
  const now = serializableTimestamp();
  store.doctors = store.doctors.map((d) =>
    d.id === docId
      ? {
          ...d,
          ...(updates.doctorId ? { doctorId: sanitizeStr(updates.doctorId, 32).toUpperCase() } : {}),
          ...(updates.fullName ? { fullName: sanitizeStr(updates.fullName, 120) } : {}),
          ...(updates.specialization ? { specialization: sanitizeStr(updates.specialization, 80) } : {}),
          ...(updates.availabilityStatus ? { availabilityStatus: updates.availabilityStatus } : {}),
          ...(updates.workingHours !== undefined ? { workingHours: sanitizeStr(updates.workingHours, 80) } : {}),
          ...(updates.avatarUrl !== undefined ? { avatarUrl: sanitizeStr(updates.avatarUrl, 500) } : {}),
          ...(updates.phone ? { phone: sanitizeStr(updates.phone, 32) } : {}),
          ...(updates.email ? { email: sanitizeStr(updates.email, 180) } : {}),
          updatedAt: now,
        }
      : d
  );
  store.publicDoctors = store.doctors.map((d) => ({
    id: d.id,
    ownerId: d.ownerId,
    doctorId: d.doctorId,
    fullName: d.fullName,
    specialization: d.specialization,
    availabilityStatus: d.availabilityStatus,
    workingHours: d.workingHours,
    avatarUrl: d.avatarUrl,
    updatedAt: now,
  }));
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Doctor',
    'Doctor',
    `Updated ${updates.fullName || docId}`,
    'Manual',
    updates.doctorId || docId
  );
  writeStore(store);
}

export async function deleteDoctor(
  uid: string,
  actorName: string,
  docId: string,
  name: string
): Promise<void> {
  const store = readStore();
  store.doctors = store.doctors.filter((d) => d.id !== docId);
  store.publicDoctors = store.publicDoctors.filter((d) => d.id !== docId);
  appendActivityLog(
    store,
    uid,
    actorName,
    'Removed Doctor',
    'Doctor',
    `Removed ${name} from directory`,
    'Manual',
    docId
  );
  writeStore(store);
}

export async function syncDoctorsToPublicDirectory(_uid: string, doctors: DoctorRecord[]): Promise<void> {
  const store = readStore();
  const now = serializableTimestamp();
  store.publicDoctors = doctors.map((d) => ({
    id: d.id,
    ownerId: d.ownerId,
    doctorId: d.doctorId,
    fullName: d.fullName,
    specialization: d.specialization,
    availabilityStatus: d.availabilityStatus,
    workingHours: d.workingHours,
    avatarUrl: d.avatarUrl,
    updatedAt: now,
  }));
  writeStore(store);
}

// Appointments + conflict check
export function hasAppointmentConflict(
  existingAppointments: AppointmentRecord[],
  doctorDocId: string,
  date: string,
  time: string,
  durationMinutes = 30,
  excludeId?: string
): AppointmentRecord | null {
  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const start = toMinutes(time);
  const end = start + durationMinutes;

  for (const appt of existingAppointments) {
    if (excludeId && appt.id === excludeId) continue;
    if (appt.status === 'Cancelled') continue;
    if (appt.doctorDocId !== doctorDocId || appt.date !== date) continue;
    const otherStart = toMinutes(appt.time);
    const otherEnd = otherStart + (appt.durationMinutes || 30);
    if (start < otherEnd && end > otherStart) {
      return appt;
    }
  }
  return null;
}

export async function createAppointment(
  uid: string,
  actorName: string,
  input: Omit<AppointmentRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('APT');
  const now = serializableTimestamp();
  const durationMinutes = Math.max(15, Math.min(240, Math.round(input.durationMinutes || 30)));
  const newAppt: AppointmentRecord = {
    id,
    ownerId: uid,
    patientUid: input.patientUid,
    appointmentId: sanitizeStr(input.appointmentId, 40).toUpperCase(),
    patientDocId: sanitizeStr(input.patientDocId, 128),
    patientName: sanitizeStr(input.patientName, 120),
    doctorDocId: sanitizeStr(input.doctorDocId, 128),
    doctorName: sanitizeStr(input.doctorName, 120),
    specialization: sanitizeStr(input.specialization || 'General Medicine', 80),
    date: sanitizeStr(input.date, 10),
    time: sanitizeStr(input.time, 5),
    durationMinutes,
    reason: sanitizeStr(input.reason || 'Administrative follow-up', 240),
    status: input.status,
    createdAt: now,
    updatedAt: now,
  };
  store.appointments.unshift(newAppt);
  if (input.status !== 'Cancelled') {
    store.bookedSlots.push({
      id: `SLOT_${id}`,
      doctorDocId: newAppt.doctorDocId,
      date: newAppt.date,
      time: newAppt.time,
      durationMinutes,
      bookedByUid: uid,
      appointmentDocId: id,
      updatedAt: now,
    });
  }
  appendActivityLog(
    store,
    uid,
    actorName,
    'Scheduled Appointment',
    'Appointment',
    `${input.patientName} with ${input.doctorName} on ${input.date} at ${input.time}`,
    source,
    input.appointmentId
  );
  writeStore(store);
  return id;
}

export async function updateAppointment(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<
    Pick<
      AppointmentRecord,
      'date' | 'time' | 'durationMinutes' | 'reason' | 'status' | 'doctorDocId' | 'doctorName' | 'specialization'
    >
  >,
  actionLabel = 'Updated Appointment'
): Promise<void> {
  const store = readStore();
  const now = serializableTimestamp();
  let updatedAppt: AppointmentRecord | null = null;
  store.appointments = store.appointments.map((a) => {
    if (a.id !== docId) return a;
    updatedAppt = {
      ...a,
      ...(updates.date ? { date: sanitizeStr(updates.date, 10) } : {}),
      ...(updates.time ? { time: sanitizeStr(updates.time, 5) } : {}),
      ...(updates.durationMinutes ? { durationMinutes: Math.round(updates.durationMinutes) } : {}),
      ...(updates.reason !== undefined ? { reason: sanitizeStr(updates.reason, 240) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.doctorDocId ? { doctorDocId: sanitizeStr(updates.doctorDocId, 128) } : {}),
      ...(updates.doctorName ? { doctorName: sanitizeStr(updates.doctorName, 120) } : {}),
      ...(updates.specialization ? { specialization: sanitizeStr(updates.specialization, 80) } : {}),
      updatedAt: now,
    };
    return updatedAppt;
  });

  if (updatedAppt) {
    const appt: AppointmentRecord = updatedAppt;
    store.bookedSlots = store.bookedSlots.filter((s) => s.appointmentDocId !== docId);
    if (appt.status !== 'Cancelled') {
      store.bookedSlots.push({
        id: `SLOT_${docId}`,
        doctorDocId: appt.doctorDocId,
        date: appt.date,
        time: appt.time,
        durationMinutes: appt.durationMinutes || 30,
        bookedByUid: uid,
        appointmentDocId: docId,
        updatedAt: now,
      });
    }
  }

  appendActivityLog(
    store,
    uid,
    actorName,
    actionLabel,
    'Appointment',
    `Appointment ${docId} updated (${updates.status || updates.date || ''})`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Reminders
export async function createReminder(
  uid: string,
  actorName: string,
  input: Omit<ReminderRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('REM');
  const now = serializableTimestamp();
  store.reminders.unshift({
    id,
    ownerId: uid,
    reminderId: sanitizeStr(input.reminderId, 40).toUpperCase(),
    appointmentId: sanitizeStr(input.appointmentId || '', 64),
    patientName: sanitizeStr(input.patientName, 120),
    doctorName: sanitizeStr(input.doctorName || '', 120),
    channel: input.channel,
    scheduledFor: sanitizeStr(input.scheduledFor, 40),
    message: sanitizeStr(input.message, 500),
    status: input.status,
    approvedBy: sanitizeStr(input.approvedBy || '', 120),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Prepared Reminder',
    'Reminder',
    `${input.channel} reminder for ${input.patientName} (${input.status})`,
    source,
    input.reminderId
  );
  writeStore(store);
  return id;
}

export async function updateReminder(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Pick<ReminderRecord, 'channel' | 'scheduledFor' | 'message' | 'status' | 'approvedBy'>>,
  actionLabel = 'Updated Reminder'
): Promise<void> {
  const store = readStore();
  store.reminders = store.reminders.map((r) =>
    r.id === docId
      ? {
          ...r,
          ...(updates.channel ? { channel: updates.channel } : {}),
          ...(updates.scheduledFor ? { scheduledFor: sanitizeStr(updates.scheduledFor, 40) } : {}),
          ...(updates.message ? { message: sanitizeStr(updates.message, 500) } : {}),
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.approvedBy !== undefined ? { approvedBy: sanitizeStr(updates.approvedBy, 120) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : r
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    actionLabel,
    'Reminder',
    `Reminder ${docId} set to ${updates.status || 'updated'}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Insurance
export async function createInsuranceRecord(
  uid: string,
  actorName: string,
  input: Omit<InsuranceRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('INS');
  const now = serializableTimestamp();
  store.insuranceRecords.unshift({
    id,
    ownerId: uid,
    recordId: sanitizeStr(input.recordId, 40).toUpperCase(),
    patientName: sanitizeStr(input.patientName, 120),
    provider: sanitizeStr(input.provider, 120),
    policyNumber: sanitizeStr(input.policyNumber, 64),
    expiryDate: sanitizeStr(input.expiryDate, 10),
    verificationStatus: input.verificationStatus,
    documentName: sanitizeStr(input.documentName || '', 180),
    coverageSummary: sanitizeStr(input.coverageSummary || '', 240),
    notes: sanitizeStr(input.notes || '', 500),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Added Insurance Policy',
    'Insurance',
    `${input.provider} policy for ${input.patientName}`,
    'Manual',
    input.recordId
  );
  writeStore(store);
  return id;
}

export async function updateInsuranceRecord(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Omit<InsuranceRecord, 'id' | 'ownerId' | 'recordId' | 'patientName' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const store = readStore();
  store.insuranceRecords = store.insuranceRecords.map((ins) =>
    ins.id === docId
      ? {
          ...ins,
          ...(updates.provider ? { provider: sanitizeStr(updates.provider, 120) } : {}),
          ...(updates.policyNumber ? { policyNumber: sanitizeStr(updates.policyNumber, 64) } : {}),
          ...(updates.expiryDate ? { expiryDate: sanitizeStr(updates.expiryDate, 10) } : {}),
          ...(updates.verificationStatus ? { verificationStatus: updates.verificationStatus } : {}),
          ...(updates.documentName !== undefined ? { documentName: sanitizeStr(updates.documentName, 180) } : {}),
          ...(updates.coverageSummary !== undefined ? { coverageSummary: sanitizeStr(updates.coverageSummary, 240) } : {}),
          ...(updates.notes !== undefined ? { notes: sanitizeStr(updates.notes, 500) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : ins
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Insurance Record',
    'Insurance',
    `Policy ${docId} status: ${updates.verificationStatus || 'updated'}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Billing / Invoices
export async function createInvoice(
  uid: string,
  actorName: string,
  input: Omit<InvoiceRecord, 'id' | 'ownerId' | 'balanceDue' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('INV');
  const now = serializableTimestamp();
  const amount = Math.max(0, Number(input.amount) || 0);
  const paidAmount = Math.min(amount, Math.max(0, Number(input.paidAmount) || 0));
  const balanceDue = Math.max(0, Number((amount - paidAmount).toFixed(2)));
  store.invoices.unshift({
    id,
    ownerId: uid,
    invoiceId: sanitizeStr(input.invoiceId, 40).toUpperCase(),
    patientName: sanitizeStr(input.patientName, 120),
    serviceDescription: sanitizeStr(input.serviceDescription, 200),
    amount,
    paidAmount,
    balanceDue,
    dueDate: sanitizeStr(input.dueDate, 10),
    status: balanceDue === 0 ? 'Paid' : input.status,
    inquiryNotes: sanitizeStr(input.inquiryNotes || '', 500),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Generated Invoice',
    'Billing',
    `Created ${input.invoiceId} for ${input.patientName} ($${amount.toFixed(2)})`,
    'Manual',
    input.invoiceId
  );
  writeStore(store);
  return id;
}

export async function updateInvoice(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Pick<InvoiceRecord, 'serviceDescription' | 'amount' | 'paidAmount' | 'balanceDue' | 'dueDate' | 'status' | 'inquiryNotes'>>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<void> {
  const store = readStore();
  store.invoices = store.invoices.map((inv) =>
    inv.id === docId
      ? {
          ...inv,
          ...(updates.serviceDescription ? { serviceDescription: sanitizeStr(updates.serviceDescription, 200) } : {}),
          ...(updates.amount !== undefined ? { amount: Math.max(0, Number(updates.amount)) } : {}),
          ...(updates.paidAmount !== undefined ? { paidAmount: Math.max(0, Number(updates.paidAmount)) } : {}),
          ...(updates.balanceDue !== undefined ? { balanceDue: Math.max(0, Number(updates.balanceDue)) } : {}),
          ...(updates.dueDate ? { dueDate: sanitizeStr(updates.dueDate, 10) } : {}),
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.inquiryNotes !== undefined ? { inquiryNotes: sanitizeStr(updates.inquiryNotes, 500) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : inv
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Billing Record',
    'Billing',
    `Invoice ${docId} updated (${updates.status || 'notes'})`,
    source,
    docId
  );
  writeStore(store);
}

// Documents
export async function createDocumentRecord(
  uid: string,
  actorName: string,
  input: Omit<DocumentRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('DOCM');
  const now = serializableTimestamp();
  store.documents.unshift({
    id,
    ownerId: uid,
    documentId: sanitizeStr(input.documentId, 40).toUpperCase(),
    title: sanitizeStr(input.title, 160),
    category: input.category,
    relatedPatientName: sanitizeStr(input.relatedPatientName || '', 120),
    fileName: sanitizeStr(input.fileName, 180),
    mimeType: sanitizeStr(input.mimeType || 'application/pdf', 100),
    sizeLabel: sanitizeStr(input.sizeLabel || '240 KB', 32),
    status: input.status,
    uploadedBy: sanitizeStr(input.uploadedBy, 120),
    notes: sanitizeStr(input.notes || '', 500),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Uploaded Document',
    'Document',
    `Uploaded ${input.title} (${input.category})`,
    'Manual',
    input.documentId
  );
  writeStore(store);
  return id;
}

export async function updateDocumentRecord(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Pick<DocumentRecord, 'title' | 'category' | 'relatedPatientName' | 'status' | 'notes'>>
): Promise<void> {
  const store = readStore();
  store.documents = store.documents.map((docItem) =>
    docItem.id === docId
      ? {
          ...docItem,
          ...(updates.title ? { title: sanitizeStr(updates.title, 160) } : {}),
          ...(updates.category ? { category: updates.category } : {}),
          ...(updates.relatedPatientName !== undefined ? { relatedPatientName: sanitizeStr(updates.relatedPatientName, 120) } : {}),
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.notes !== undefined ? { notes: sanitizeStr(updates.notes, 500) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : docItem
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Document Status',
    'Document',
    `Document ${docId} set to ${updates.status || 'updated'}`,
    'Manual',
    docId
  );
  writeStore(store);
}

export async function deleteDocumentRecord(
  uid: string,
  actorName: string,
  docId: string,
  title: string
): Promise<void> {
  const store = readStore();
  store.documents = store.documents.filter((d) => d.id !== docId);
  appendActivityLog(
    store,
    uid,
    actorName,
    'Deleted Document',
    'Document',
    `Removed document ${title}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Medical Histories
export async function createMedicalHistory(
  uid: string,
  actorName: string,
  input: Omit<MedicalHistoryRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('HIS');
  const now = serializableTimestamp();
  store.medicalHistories.unshift({
    id,
    ownerId: uid,
    historyId: sanitizeStr(input.historyId, 40).toUpperCase(),
    ...(input.patientDocId ? { patientDocId: sanitizeStr(input.patientDocId, 128) } : {}),
    patientName: sanitizeStr(input.patientName, 120),
    bloodGroup: sanitizeStr(input.bloodGroup || '', 12),
    allergies: sanitizeStr(input.allergies || 'None reported', 300),
    chronicConditions: sanitizeStr(input.chronicConditions || 'None reported', 400),
    pastSurgeries: sanitizeStr(input.pastSurgeries || '', 400),
    familyHistory: sanitizeStr(input.familyHistory || '', 400),
    clinicalNotes: sanitizeStr(input.clinicalNotes || '', 600),
    recordedDate: sanitizeStr(input.recordedDate, 10),
    recordedBy: sanitizeStr(input.recordedBy || actorName, 120),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Recorded Medical History',
    'MedicalHistory',
    `Added medical history for ${input.patientName}`,
    'Manual',
    input.historyId
  );
  writeStore(store);
  return id;
}

export async function updateMedicalHistory(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<
    Pick<
      MedicalHistoryRecord,
      'bloodGroup' | 'allergies' | 'chronicConditions' | 'pastSurgeries' | 'familyHistory' | 'clinicalNotes' | 'recordedDate' | 'recordedBy'
    >
  >
): Promise<void> {
  const store = readStore();
  store.medicalHistories = store.medicalHistories.map((h) =>
    h.id === docId
      ? {
          ...h,
          ...(updates.bloodGroup !== undefined ? { bloodGroup: sanitizeStr(updates.bloodGroup, 12) } : {}),
          ...(updates.allergies !== undefined ? { allergies: sanitizeStr(updates.allergies, 300) } : {}),
          ...(updates.chronicConditions !== undefined ? { chronicConditions: sanitizeStr(updates.chronicConditions, 400) } : {}),
          ...(updates.pastSurgeries !== undefined ? { pastSurgeries: sanitizeStr(updates.pastSurgeries, 400) } : {}),
          ...(updates.familyHistory !== undefined ? { familyHistory: sanitizeStr(updates.familyHistory, 400) } : {}),
          ...(updates.clinicalNotes !== undefined ? { clinicalNotes: sanitizeStr(updates.clinicalNotes, 600) } : {}),
          ...(updates.recordedDate ? { recordedDate: sanitizeStr(updates.recordedDate, 10) } : {}),
          ...(updates.recordedBy ? { recordedBy: sanitizeStr(updates.recordedBy, 120) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : h
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Medical History',
    'MedicalHistory',
    `Updated medical history ${docId}`,
    'Manual',
    docId
  );
  writeStore(store);
}

export async function deleteMedicalHistory(
  uid: string,
  actorName: string,
  docId: string,
  patientName: string
): Promise<void> {
  const store = readStore();
  store.medicalHistories = store.medicalHistories.filter((h) => h.id !== docId);
  appendActivityLog(
    store,
    uid,
    actorName,
    'Deleted Medical History',
    'MedicalHistory',
    `Removed medical history entry for ${patientName}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Medical Reports
export async function createMedicalReport(
  uid: string,
  actorName: string,
  input: Omit<MedicalReportRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('REP');
  const now = serializableTimestamp();
  store.medicalReports.unshift({
    id,
    ownerId: uid,
    reportId: sanitizeStr(input.reportId, 40).toUpperCase(),
    ...(input.patientDocId ? { patientDocId: sanitizeStr(input.patientDocId, 128) } : {}),
    patientName: sanitizeStr(input.patientName, 120),
    doctorName: sanitizeStr(input.doctorName, 120),
    reportType: input.reportType,
    title: sanitizeStr(input.title, 160),
    reportDate: sanitizeStr(input.reportDate, 10),
    summary: sanitizeStr(input.summary, 600),
    fileName: sanitizeStr(input.fileName || '', 180),
    status: input.status,
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Added Medical Report',
    'MedicalReport',
    `${input.title} for ${input.patientName}`,
    'Manual',
    input.reportId
  );
  writeStore(store);
  return id;
}

export async function updateMedicalReport(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<
    Pick<MedicalReportRecord, 'doctorName' | 'reportType' | 'title' | 'reportDate' | 'summary' | 'fileName' | 'status'>
  >
): Promise<void> {
  const store = readStore();
  store.medicalReports = store.medicalReports.map((r) =>
    r.id === docId
      ? {
          ...r,
          ...(updates.doctorName ? { doctorName: sanitizeStr(updates.doctorName, 120) } : {}),
          ...(updates.reportType ? { reportType: updates.reportType } : {}),
          ...(updates.title ? { title: sanitizeStr(updates.title, 160) } : {}),
          ...(updates.reportDate ? { reportDate: sanitizeStr(updates.reportDate, 10) } : {}),
          ...(updates.summary ? { summary: sanitizeStr(updates.summary, 600) } : {}),
          ...(updates.fileName !== undefined ? { fileName: sanitizeStr(updates.fileName, 180) } : {}),
          ...(updates.status ? { status: updates.status } : {}),
          updatedAt: serializableTimestamp(),
        }
      : r
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Medical Report',
    'MedicalReport',
    `Updated report ${docId} (${updates.status || 'details'})`,
    'Manual',
    docId
  );
  writeStore(store);
}

export async function deleteMedicalReport(
  uid: string,
  actorName: string,
  docId: string,
  title: string
): Promise<void> {
  const store = readStore();
  store.medicalReports = store.medicalReports.filter((r) => r.id !== docId);
  appendActivityLog(
    store,
    uid,
    actorName,
    'Deleted Medical Report',
    'MedicalReport',
    `Removed medical report ${title}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// Prescriptions
export async function createPrescription(
  uid: string,
  actorName: string,
  input: Omit<PrescriptionRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('RX');
  const now = serializableTimestamp();
  const refills = Math.max(0, Math.min(12, Math.round(Number(input.refillsRemaining) || 0)));
  store.prescriptions.unshift({
    id,
    ownerId: uid,
    prescriptionId: sanitizeStr(input.prescriptionId, 40).toUpperCase(),
    ...(input.patientDocId ? { patientDocId: sanitizeStr(input.patientDocId, 128) } : {}),
    patientName: sanitizeStr(input.patientName, 120),
    doctorName: sanitizeStr(input.doctorName, 120),
    medicationName: sanitizeStr(input.medicationName, 140),
    dosage: sanitizeStr(input.dosage, 80),
    frequency: sanitizeStr(input.frequency, 120),
    prescribedDate: sanitizeStr(input.prescribedDate, 10),
    refillsRemaining: refills,
    status: input.status,
    instructions: sanitizeStr(input.instructions || '', 400),
    createdAt: now,
    updatedAt: now,
  });
  appendActivityLog(
    store,
    uid,
    actorName,
    'Issued Prescription',
    'Prescription',
    `${input.medicationName} (${input.dosage}) for ${input.patientName}`,
    'Manual',
    input.prescriptionId
  );
  writeStore(store);
  return id;
}

export async function updatePrescription(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<
    Pick<
      PrescriptionRecord,
      'doctorName' | 'medicationName' | 'dosage' | 'frequency' | 'prescribedDate' | 'refillsRemaining' | 'status' | 'instructions'
    >
  >
): Promise<void> {
  const store = readStore();
  store.prescriptions = store.prescriptions.map((rx) =>
    rx.id === docId
      ? {
          ...rx,
          ...(updates.doctorName ? { doctorName: sanitizeStr(updates.doctorName, 120) } : {}),
          ...(updates.medicationName ? { medicationName: sanitizeStr(updates.medicationName, 140) } : {}),
          ...(updates.dosage ? { dosage: sanitizeStr(updates.dosage, 80) } : {}),
          ...(updates.frequency ? { frequency: sanitizeStr(updates.frequency, 120) } : {}),
          ...(updates.prescribedDate ? { prescribedDate: sanitizeStr(updates.prescribedDate, 10) } : {}),
          ...(updates.refillsRemaining !== undefined
            ? { refillsRemaining: Math.max(0, Math.min(12, Math.round(Number(updates.refillsRemaining) || 0))) }
            : {}),
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.instructions !== undefined ? { instructions: sanitizeStr(updates.instructions, 400) } : {}),
          updatedAt: serializableTimestamp(),
        }
      : rx
  );
  appendActivityLog(
    store,
    uid,
    actorName,
    'Updated Prescription',
    'Prescription',
    `Updated prescription ${docId} (${updates.status || 'details'})`,
    'Manual',
    docId
  );
  writeStore(store);
}

export async function deletePrescription(
  uid: string,
  actorName: string,
  docId: string,
  medicationName: string
): Promise<void> {
  const store = readStore();
  store.prescriptions = store.prescriptions.filter((rx) => rx.id !== docId);
  appendActivityLog(
    store,
    uid,
    actorName,
    'Deleted Prescription',
    'Prescription',
    `Removed prescription ${medicationName}`,
    'Manual',
    docId
  );
  writeStore(store);
}

// AI Messages
export async function saveAiMessage(
  uid: string,
  input: Omit<AiMessageRecord, 'id' | 'ownerId' | 'createdAt' | 'proposedPayload'>
): Promise<string> {
  const store = readStore();
  const id = generateSafeDocId('MSG');
  store.aiMessages.push({
    id,
    ownerId: uid,
    role: input.role,
    content: sanitizeStr(input.content, 4000),
    actionStatus: input.actionStatus,
    ...(input.actionType ? { actionType: sanitizeStr(input.actionType, 64) } : {}),
    ...(input.actionTitle ? { actionTitle: sanitizeStr(input.actionTitle, 160) } : {}),
    ...(input.actionSummary ? { actionSummary: sanitizeStr(input.actionSummary, 400) } : {}),
    createdAt: serializableTimestamp(),
  });
  writeStore(store);
  return id;
}

export async function updateAiMessageActionStatus(
  docId: string,
  status: 'approved' | 'declined'
): Promise<void> {
  const store = readStore();
  store.aiMessages = store.aiMessages.map((m) => (m.id === docId ? { ...m, actionStatus: status } : m));
  writeStore(store);
}

export async function seedDemoHospitalData(_uid: string, actorName: string): Promise<void> {
  const seeded = buildSeedStore(actorName);
  writeStore(seeded);
}

export async function resetDemoWorkspace(actorName = 'Dr. Alex Morgan'): Promise<void> {
  const seeded = buildSeedStore(actorName);
  writeStore(seeded);
}

// ======================================================
// Patient Self-Service Portal APIs (Local Workspace)
// ======================================================

export async function listPublicDoctors(): Promise<PublicDoctorRecord[]> {
  return readStore().publicDoctors;
}

export async function listBookedSlots(): Promise<BookedSlotRecord[]> {
  return readStore().bookedSlots;
}

export async function listPatientAppointments(_uid: string): Promise<AppointmentRecord[]> {
  const store = readStore();
  return [...store.appointments]
    .filter((a) => a.patientUid === _uid || a.patientName === store.patientSelfProfile.fullName)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
}

export async function getPatientSelfProfile(
  _uid: string,
  fallbackName: string,
  fallbackEmail: string
): Promise<PatientSelfProfile> {
  const store = readStore();
  if (store.patientSelfProfile) return store.patientSelfProfile;
  return {
    id: LOCAL_ADMIN_UID,
    uid: LOCAL_ADMIN_UID,
    fullName: fallbackName || 'Olivia Bennett',
    email: fallbackEmail || 'olivia.bennett@example.org',
    phone: '+1 (555) 301-1182',
    dateOfBirth: '1988-04-14',
    insuranceProvider: 'Aetna Health',
    policyNumber: 'AET-88412-90',
    updatedAt: null,
  };
}

export async function savePatientSelfProfile(
  _uid: string,
  input: Omit<PatientSelfProfile, 'id' | 'uid' | 'updatedAt'>
): Promise<void> {
  const store = readStore();
  store.patientSelfProfile = {
    id: LOCAL_ADMIN_UID,
    uid: LOCAL_ADMIN_UID,
    fullName: sanitizeStr(input.fullName, 120),
    email: sanitizeStr(input.email, 180),
    phone: sanitizeStr(input.phone, 32),
    dateOfBirth: sanitizeStr(input.dateOfBirth, 10),
    insuranceProvider: sanitizeStr(input.insuranceProvider || '', 120),
    policyNumber: sanitizeStr(input.policyNumber || '', 64),
    updatedAt: serializableTimestamp(),
  };
  writeStore(store);
}

export async function bookPatientAppointment(
  uid: string,
  patientName: string,
  doctor: PublicDoctorRecord,
  date: string,
  time: string,
  reason: string
): Promise<string> {
  const store = readStore();
  const apptDocId = generateSafeDocId('APT');
  const code = `APT-${Math.floor(600 + Math.random() * 399)}`;
  const now = serializableTimestamp();

  store.appointments.unshift({
    id: apptDocId,
    ownerId: uid,
    patientUid: uid,
    appointmentId: code,
    patientDocId: uid,
    patientName: sanitizeStr(patientName, 120),
    doctorDocId: sanitizeStr(doctor.id, 128),
    doctorName: sanitizeStr(doctor.fullName, 120),
    specialization: sanitizeStr(doctor.specialization, 80),
    date: sanitizeStr(date, 10),
    time: sanitizeStr(time, 5),
    durationMinutes: 30,
    reason: sanitizeStr(reason || 'Patient portal appointment request', 240),
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  });

  store.bookedSlots.push({
    id: `SLOT_${apptDocId}`,
    doctorDocId: sanitizeStr(doctor.id, 128),
    date: sanitizeStr(date, 10),
    time: sanitizeStr(time, 5),
    durationMinutes: 30,
    bookedByUid: uid,
    appointmentDocId: apptDocId,
    updatedAt: now,
  });

  store.reminders.unshift({
    id: generateSafeDocId('REM'),
    ownerId: uid,
    reminderId: `REM-${Math.floor(600 + Math.random() * 399)}`,
    appointmentId: code,
    patientName: sanitizeStr(patientName, 120),
    doctorName: doctor.fullName,
    channel: 'Email',
    scheduledFor: `${date} 08:00`,
    message: `Your appointment request with ${doctor.fullName} on ${date} at ${time} has been received.`,
    status: 'Pending',
    approvedBy: '',
    createdAt: now,
    updatedAt: now,
  });

  appendActivityLog(
    store,
    uid,
    patientName,
    'Patient Booked Appointment',
    'Appointment',
    `${patientName} requested ${doctor.fullName} on ${date} at ${time}`,
    'Manual',
    code
  );
  writeStore(store);
  return apptDocId;
}

export async function cancelPatientAppointment(
  uid: string,
  patientName: string,
  appt: AppointmentRecord
): Promise<void> {
  const store = readStore();
  store.appointments = store.appointments.map((a) =>
    a.id === appt.id ? { ...a, status: 'Cancelled', updatedAt: serializableTimestamp() } : a
  );
  store.bookedSlots = store.bookedSlots.filter((s) => s.appointmentDocId !== appt.id);
  appendActivityLog(
    store,
    uid,
    patientName,
    'Patient Cancelled Appointment',
    'Appointment',
    `Cancelled ${appt.appointmentId} with ${appt.doctorName}`,
    'Manual',
    appt.appointmentId
  );
  writeStore(store);
}

export type { AiMode };
