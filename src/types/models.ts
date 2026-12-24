export interface LocalTimestamp {
  toMillis: () => number;
}

type Timestamp = LocalTimestamp;

export type UserRole = 'admin' | 'staff' | 'viewer' | 'patient';
export type PortalType = 'admin' | 'patient';
export type PatientStatus = 'Active' | 'Inactive';
export type InsuranceVerificationStatus = 'Pending' | 'Verified' | 'Expired' | 'Incomplete';
export type DoctorAvailability = 'Available' | 'In Consultation' | 'On Leave';
export type AppointmentStatus = 'Scheduled' | 'Pending' | 'Completed' | 'Cancelled';
export type ReminderChannel = 'SMS' | 'Email' | 'Phone';
export type ReminderStatus = 'Pending' | 'Approved' | 'Sent' | 'Failed';
export type InvoiceStatus = 'Pending' | 'Paid' | 'Overdue' | 'Inquiry Open';
export type DocumentCategory = 'Patient' | 'Insurance' | 'Billing' | 'Administrative';
export type DocumentStatus = 'Verified' | 'Pending Review' | 'Archived';
export type AiActionStatus = 'none' | 'pending' | 'approved' | 'declined';
export type AiMode = 'gemini_proxy' | 'fastapi_ai';
export type MedicalReportType =
  | 'Lab Panel'
  | 'Radiology / Imaging'
  | 'Cardiology ECG'
  | 'Pathology'
  | 'Discharge Summary';
export type MedicalReportStatus = 'Finalized' | 'Pending Review' | 'Archived';
export type PrescriptionStatus = 'Active' | 'Completed' | 'Discontinued';

// Validation constants for workspace records
export const FIELD_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  ID_MIN: 3,
  ID_MAX: 40,
  PHONE_MIN: 7,
  PHONE_MAX: 32,
  EMAIL_MAX: 180,
  NOTES_MAX: 600,
  MESSAGE_MAX: 500,
  TITLE_MAX: 160,
  SUMMARY_MAX: 240,
  REASON_MAX: 240,
  DOC_NAME_MAX: 180,
  AI_CONTENT_MAX: 4000,
} as const;

export const PATTERNS = {
  DOC_ID: /^[a-zA-Z0-9_-]+$/,
  CODE_ID: /^[A-Z0-9_-]+$/,
  DATE: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME: /^[0-9]{2}:[0-9]{2}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;

export interface UserProfile {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  department?: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PatientRecord {
  id: string;
  ownerId: string;
  patientId: string;
  fullName: string;
  phone: string;
  email: string;
  dateOfBirth: string;
  registrationDate: string;
  status: PatientStatus;
  insuranceStatus?: 'Verified' | 'Pending' | 'Expired' | 'None';
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DoctorRecord {
  id: string;
  ownerId: string;
  doctorId: string;
  fullName: string;
  specialization: string;
  phone: string;
  email: string;
  availabilityStatus: DoctorAvailability;
  workingHours?: string;
  avatarUrl?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AppointmentRecord {
  id: string;
  ownerId: string;
  patientUid?: string;
  appointmentId: string;
  patientDocId: string;
  patientName: string;
  doctorDocId: string;
  doctorName: string;
  specialization?: string;
  date: string;
  time: string;
  durationMinutes: number;
  reason?: string;
  status: AppointmentStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PublicDoctorRecord {
  id: string;
  ownerId: string;
  doctorId: string;
  fullName: string;
  specialization: string;
  availabilityStatus: DoctorAvailability;
  workingHours?: string;
  avatarUrl?: string;
  updatedAt?: Timestamp | null;
}

export interface BookedSlotRecord {
  id: string;
  doctorDocId: string;
  date: string;
  time: string;
  durationMinutes: number;
  bookedByUid: string;
  appointmentDocId: string;
  updatedAt?: Timestamp | null;
}

export interface PatientSelfProfile {
  id: string;
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  insuranceProvider?: string;
  policyNumber?: string;
  updatedAt?: Timestamp | null;
}

export interface ReminderRecord {
  id: string;
  ownerId: string;
  reminderId: string;
  appointmentId?: string;
  patientName: string;
  doctorName?: string;
  channel: ReminderChannel;
  scheduledFor: string;
  message: string;
  status: ReminderStatus;
  approvedBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InsuranceRecord {
  id: string;
  ownerId: string;
  recordId: string;
  patientName: string;
  provider: string;
  policyNumber: string;
  expiryDate: string;
  verificationStatus: InsuranceVerificationStatus;
  documentName?: string;
  coverageSummary?: string;
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InvoiceRecord {
  id: string;
  ownerId: string;
  invoiceId: string;
  patientName: string;
  serviceDescription: string;
  amount: number;
  paidAmount: number;
  balanceDue: number;
  dueDate: string;
  status: InvoiceStatus;
  inquiryNotes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DocumentRecord {
  id: string;
  ownerId: string;
  documentId: string;
  title: string;
  category: DocumentCategory;
  relatedPatientName?: string;
  fileName: string;
  mimeType?: string;
  sizeLabel?: string;
  status: DocumentStatus;
  uploadedBy: string;
  notes?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MedicalHistoryRecord {
  id: string;
  ownerId: string;
  historyId: string;
  patientDocId?: string;
  patientName: string;
  bloodGroup?: string;
  allergies: string;
  chronicConditions: string;
  pastSurgeries?: string;
  familyHistory?: string;
  clinicalNotes?: string;
  recordedDate: string;
  recordedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MedicalReportRecord {
  id: string;
  ownerId: string;
  reportId: string;
  patientDocId?: string;
  patientName: string;
  doctorName: string;
  reportType: MedicalReportType;
  title: string;
  reportDate: string;
  summary: string;
  fileName?: string;
  status: MedicalReportStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PrescriptionRecord {
  id: string;
  ownerId: string;
  prescriptionId: string;
  patientDocId?: string;
  patientName: string;
  doctorName: string;
  medicationName: string;
  dosage: string;
  frequency: string;
  prescribedDate: string;
  refillsRemaining: number;
  status: PrescriptionStatus;
  instructions?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ProposedAiAction {
  type: 'register_patient' | 'schedule_appointment' | 'prepare_reminder' | 'flag_billing_inquiry';
  title: string;
  summary: string;
  payload: Record<string, string | number>;
}

export interface AiMessageRecord {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  actionStatus: AiActionStatus;
  actionType?: string;
  actionTitle?: string;
  actionSummary?: string;
  proposedPayload?: Record<string, string | number>;
  createdAt?: Timestamp | null;
}

export interface ActivityLogRecord {
  id: string;
  ownerId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string;
  source: 'Manual' | 'AI Approved';
  details: string;
  createdAt?: Timestamp | null;
}

export interface WorkspaceSettingsRecord {
  ownerId: string;
  apiBaseUrl: string;
  aiMode: AiMode;
  demoSeeded: boolean;
  facilityName: string;
  updatedAt?: Timestamp | null;
}

export function generateSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `${prefix}_${stamp}_${rand}`;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function offsetDateISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
