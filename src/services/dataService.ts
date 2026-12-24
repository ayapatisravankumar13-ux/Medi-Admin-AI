import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  handleFirestoreError,
  BOOTSTRAPPED_ADMIN_EMAIL,
} from '../firebase/config';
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
  PortalType,
  AiMode,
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

function sanitizeStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export async function ensureUserProfile(
  user: {
    uid: string;
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
    emailVerified: boolean;
  },
  preferredPortal: PortalType = 'admin',
  customDepartment?: string
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as Omit<UserProfile, 'id'>;
      return { id: snap.id, ...data };
    }
    const isAdminEmail =
      user.emailVerified && user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
    const role: UserRole =
      preferredPortal === 'patient'
        ? isAdminEmail
          ? 'admin'
          : 'patient'
        : isAdminEmail
        ? 'admin'
        : 'staff';
    const payload = {
      uid: user.uid,
      displayName: sanitizeStr(user.displayName || user.email?.split('@')[0] || 'User', 120),
      email: sanitizeStr(user.email || 'user@mediadmin.local', 180),
      photoURL: sanitizeStr(user.photoURL || (role === 'patient' ? '' : DOCTOR_AVATARS.admin), 500),
      role,
      department:
        role === 'patient'
          ? 'Patient Portal'
          : sanitizeStr(
              customDepartment || (isAdminEmail ? 'Executive Operations' : 'Patient Administration'),
              80
            ),
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      id: user.uid,
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getWorkspaceSettings(uid: string): Promise<WorkspaceSettingsRecord> {
  const path = `workspaceSettings/${uid}`;
  try {
    const ref = doc(db, 'workspaceSettings', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as WorkspaceSettingsRecord;
    }
    const initial = {
      ownerId: uid,
      apiBaseUrl: 'http://127.0.0.1:8000',
      aiMode: 'gemini_proxy' as AiMode,
      demoSeeded: false,
      facilityName: 'Meridian General Medical Center',
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, initial);
    return { ...initial, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateWorkspaceSettings(
  uid: string,
  updates: Partial<Pick<WorkspaceSettingsRecord, 'apiBaseUrl' | 'aiMode' | 'facilityName' | 'demoSeeded'>>
): Promise<void> {
  const path = `workspaceSettings/${uid}`;
  const ref = doc(db, 'workspaceSettings', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        apiBaseUrl: updates.apiBaseUrl ?? 'http://127.0.0.1:8000',
        aiMode: updates.aiMode ?? 'gemini_proxy',
        demoSeeded: updates.demoSeeded ?? false,
        facilityName: updates.facilityName ?? 'Meridian General Medical Center',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  updates: { displayName: string; department: string; photoURL?: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: sanitizeStr(updates.displayName, 120),
      department: sanitizeStr(updates.department, 80),
      ...(updates.photoURL ? { photoURL: sanitizeStr(updates.photoURL, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleByAdmin(
  targetUid: string,
  role: UserRole,
  active: boolean
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role,
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function listOwned<T extends { id: string }>(
  collectionName: string,
  uid: string,
  maxItems = 100
): Promise<T[]> {
  try {
    const q = query(
      collection(db, collectionName),
      where('ownerId', '==', uid),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) } as T));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionName);
  }
}

export async function listAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }));
  } catch {
    return [];
  }
}

async function listAllAppointmentsForAdmin(): Promise<AppointmentRecord[]> {
  try {
    const q = query(collection(db, 'appointments'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<AppointmentRecord, 'id'>) } as AppointmentRecord)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

export async function loadAllWorkspaceData(uid: string, isAdmin: boolean) {
  const [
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
  ] = await Promise.all([
    listOwned<PatientRecord>('patients', uid, 120),
    listOwned<DoctorRecord>('doctors', uid, 60),
    isAdmin ? listAllAppointmentsForAdmin() : listOwned<AppointmentRecord>('appointments', uid, 150),
    listOwned<ReminderRecord>('reminders', uid, 100),
    listOwned<InsuranceRecord>('insuranceRecords', uid, 100),
    listOwned<InvoiceRecord>('invoices', uid, 120),
    listOwned<DocumentRecord>('documents', uid, 100),
    listOwned<MedicalHistoryRecord>('medicalHistories', uid, 120),
    listOwned<MedicalReportRecord>('medicalReports', uid, 120),
    listOwned<PrescriptionRecord>('prescriptions', uid, 120),
    listOwned<AiMessageRecord>('aiMessages', uid, 80),
    listOwned<ActivityLogRecord>('activityLogs', uid, 120),
    getWorkspaceSettings(uid),
    isAdmin ? listAllUsersAdmin() : Promise.resolve([]),
  ]);

  const sortByCreated = <T extends { createdAt?: { toMillis?: () => number } | null }>(arr: T[]) =>
    [...arr].sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

  return {
    patients: sortByCreated(patients),
    doctors: sortByCreated(doctors),
    appointments: [...appointments].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
    reminders: sortByCreated(reminders),
    insuranceRecords: sortByCreated(insuranceRecords),
    invoices: sortByCreated(invoices),
    documents: sortByCreated(documents),
    medicalHistories: sortByCreated(medicalHistories),
    medicalReports: sortByCreated(medicalReports),
    prescriptions: sortByCreated(prescriptions),
    aiMessages: [...aiMessages].sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)),
    activityLogs: sortByCreated(activityLogs),
    settings,
    users,
  };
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
  const id = generateSafeDocId('LOG');
  const path = `activityLogs/${id}`;
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      ownerId: uid,
      actorName: sanitizeStr(actorName, 120),
      action: sanitizeStr(action, 120),
      entityType: sanitizeStr(entityType, 40),
      ...(entityId ? { entityId: sanitizeStr(entityId, 64) } : {}),
      source,
      details: sanitizeStr(details, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Patients
export async function createPatient(
  uid: string,
  actorName: string,
  input: Omit<PatientRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<string> {
  const id = generateSafeDocId('PAT');
  try {
    await setDoc(doc(db, 'patients', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(
      uid,
      actorName,
      'Registered Patient',
      'Patient',
      `Added ${input.fullName} (${input.patientId})`,
      source,
      input.patientId
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `patients/${id}`);
  }
}

export async function updatePatient(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Omit<PatientRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'patients', docId), {
      ...(updates.patientId ? { patientId: sanitizeStr(updates.patientId, 32).toUpperCase() } : {}),
      ...(updates.fullName ? { fullName: sanitizeStr(updates.fullName, 120) } : {}),
      ...(updates.phone ? { phone: sanitizeStr(updates.phone, 32) } : {}),
      ...(updates.email ? { email: sanitizeStr(updates.email, 180) } : {}),
      ...(updates.dateOfBirth ? { dateOfBirth: sanitizeStr(updates.dateOfBirth, 10) } : {}),
      ...(updates.registrationDate ? { registrationDate: sanitizeStr(updates.registrationDate, 10) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.insuranceStatus ? { insuranceStatus: updates.insuranceStatus } : {}),
      ...(updates.notes !== undefined ? { notes: sanitizeStr(updates.notes, 600) } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Patient', 'Patient', `Updated record ${updates.fullName || docId}`, 'Manual', updates.patientId || docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `patients/${docId}`);
  }
}

export async function deletePatient(uid: string, actorName: string, docId: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'patients', docId));
    await logActivity(uid, actorName, 'Deleted Patient', 'Patient', `Removed patient record ${name}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `patients/${docId}`);
  }
}

// Doctors
export async function createDoctor(
  uid: string,
  actorName: string,
  input: Omit<DoctorRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('DOC');
  try {
    await setDoc(doc(db, 'doctors', id), {
      ownerId: uid,
      doctorId: sanitizeStr(input.doctorId, 32).toUpperCase(),
      fullName: sanitizeStr(input.fullName, 120),
      specialization: sanitizeStr(input.specialization, 80),
      phone: sanitizeStr(input.phone, 32),
      email: sanitizeStr(input.email, 180),
      availabilityStatus: input.availabilityStatus,
      workingHours: sanitizeStr(input.workingHours || 'Mon–Fri, 08:30–17:00', 80),
      avatarUrl: sanitizeStr(input.avatarUrl || '', 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'publicDoctors', id), {
      ownerId: uid,
      doctorId: sanitizeStr(input.doctorId, 32).toUpperCase(),
      fullName: sanitizeStr(input.fullName, 120),
      specialization: sanitizeStr(input.specialization, 80),
      availabilityStatus: input.availabilityStatus,
      workingHours: sanitizeStr(input.workingHours || 'Mon–Fri, 08:30–17:00', 80),
      avatarUrl: sanitizeStr(input.avatarUrl || '', 500),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Added Doctor', 'Doctor', `Added ${input.fullName} (${input.specialization})`, 'Manual', input.doctorId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `doctors/${id}`);
  }
}

export async function updateDoctor(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Omit<DoctorRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  try {
    const cleanPatch = {
      ...(updates.doctorId ? { doctorId: sanitizeStr(updates.doctorId, 32).toUpperCase() } : {}),
      ...(updates.fullName ? { fullName: sanitizeStr(updates.fullName, 120) } : {}),
      ...(updates.specialization ? { specialization: sanitizeStr(updates.specialization, 80) } : {}),
      ...(updates.availabilityStatus ? { availabilityStatus: updates.availabilityStatus } : {}),
      ...(updates.workingHours !== undefined ? { workingHours: sanitizeStr(updates.workingHours, 80) } : {}),
      ...(updates.avatarUrl !== undefined ? { avatarUrl: sanitizeStr(updates.avatarUrl, 500) } : {}),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'doctors', docId), {
      ...cleanPatch,
      ...(updates.phone ? { phone: sanitizeStr(updates.phone, 32) } : {}),
      ...(updates.email ? { email: sanitizeStr(updates.email, 180) } : {}),
    });
    try {
      await updateDoc(doc(db, 'publicDoctors', docId), cleanPatch);
    } catch {
      // Ignore if public doctor projection has not been created yet
    }
    await logActivity(uid, actorName, 'Updated Doctor', 'Doctor', `Updated ${updates.fullName || docId}`, 'Manual', updates.doctorId || docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `doctors/${docId}`);
  }
}

export async function deleteDoctor(uid: string, actorName: string, docId: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'doctors', docId));
    try {
      await deleteDoc(doc(db, 'publicDoctors', docId));
    } catch {
      // Ignore missing projection
    }
    await logActivity(uid, actorName, 'Removed Doctor', 'Doctor', `Removed ${name} from directory`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `doctors/${docId}`);
  }
}

export async function syncDoctorsToPublicDirectory(uid: string, doctors: DoctorRecord[]): Promise<void> {
  if (doctors.length === 0) return;
  try {
    const existingPublic = await getDocs(query(collection(db, 'publicDoctors'), limit(60)));
    const existingIds = new Set(existingPublic.docs.map((d) => d.id));
    const missing = doctors.filter((d) => !existingIds.has(d.id));
    if (missing.length === 0) return;
    const batch = writeBatch(db);
    for (const d of missing) {
      batch.set(doc(db, 'publicDoctors', d.id), {
        ownerId: uid,
        doctorId: sanitizeStr(d.doctorId, 32).toUpperCase(),
        fullName: sanitizeStr(d.fullName, 120),
        specialization: sanitizeStr(d.specialization, 80),
        availabilityStatus: d.availabilityStatus,
        workingHours: sanitizeStr(d.workingHours || 'Mon–Fri, 08:30–17:00', 80),
        avatarUrl: sanitizeStr(d.avatarUrl || '', 500),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch {
    // Non-fatal background sync
  }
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
  const id = generateSafeDocId('APT');
  try {
    await setDoc(doc(db, 'appointments', id), {
      ownerId: uid,
      appointmentId: sanitizeStr(input.appointmentId, 40).toUpperCase(),
      patientDocId: sanitizeStr(input.patientDocId, 128),
      patientName: sanitizeStr(input.patientName, 120),
      doctorDocId: sanitizeStr(input.doctorDocId, 128),
      doctorName: sanitizeStr(input.doctorName, 120),
      specialization: sanitizeStr(input.specialization || 'General Medicine', 80),
      date: sanitizeStr(input.date, 10),
      time: sanitizeStr(input.time, 5),
      durationMinutes: Math.max(15, Math.min(240, Math.round(input.durationMinutes || 30))),
      reason: sanitizeStr(input.reason || 'Administrative follow-up', 240),
      status: input.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (input.status !== 'Cancelled') {
      try {
        await setDoc(doc(db, 'bookedSlots', `SLOT_${id}`), {
          doctorDocId: sanitizeStr(input.doctorDocId, 128),
          date: sanitizeStr(input.date, 10),
          time: sanitizeStr(input.time, 5),
          durationMinutes: Math.max(15, Math.min(240, Math.round(input.durationMinutes || 30))),
          bookedByUid: uid,
          appointmentDocId: id,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-fatal slot projection sync
      }
    }
    await logActivity(
      uid,
      actorName,
      'Scheduled Appointment',
      'Appointment',
      `${input.patientName} with ${input.doctorName} on ${input.date} at ${input.time}`,
      source,
      input.appointmentId
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${id}`);
  }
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
  try {
    const apptRef = doc(db, 'appointments', docId);
    await updateDoc(apptRef, {
      ...(updates.date ? { date: sanitizeStr(updates.date, 10) } : {}),
      ...(updates.time ? { time: sanitizeStr(updates.time, 5) } : {}),
      ...(updates.durationMinutes ? { durationMinutes: Math.round(updates.durationMinutes) } : {}),
      ...(updates.reason !== undefined ? { reason: sanitizeStr(updates.reason, 240) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.doctorDocId ? { doctorDocId: sanitizeStr(updates.doctorDocId, 128) } : {}),
      ...(updates.doctorName ? { doctorName: sanitizeStr(updates.doctorName, 120) } : {}),
      ...(updates.specialization ? { specialization: sanitizeStr(updates.specialization, 80) } : {}),
      updatedAt: serverTimestamp(),
    });
    // Keep bookedSlots synchronized so Patient Portal reflects admin cancellations and reschedules
    try {
      const slotRef = doc(db, 'bookedSlots', `SLOT_${docId}`);
      if (updates.status === 'Cancelled') {
        await deleteDoc(slotRef);
      } else if (updates.date || updates.time || updates.durationMinutes || updates.doctorDocId) {
        const snap = await getDoc(apptRef);
        if (snap.exists()) {
          const data = snap.data() as AppointmentRecord;
          if (data.status !== 'Cancelled') {
            await deleteDoc(slotRef).catch(() => undefined);
            await setDoc(slotRef, {
              doctorDocId: sanitizeStr(data.doctorDocId, 128),
              date: sanitizeStr(data.date, 10),
              time: sanitizeStr(data.time, 5),
              durationMinutes: Math.max(15, Math.min(240, Math.round(data.durationMinutes || 30))),
              bookedByUid: uid,
              appointmentDocId: docId,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
    } catch {
      // Non-fatal slot projection sync
    }
    await logActivity(uid, actorName, actionLabel, 'Appointment', `Appointment ${docId} updated (${updates.status || updates.date || ''})`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${docId}`);
  }
}

// Reminders
export async function createReminder(
  uid: string,
  actorName: string,
  input: Omit<ReminderRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<string> {
  const id = generateSafeDocId('REM');
  try {
    await setDoc(doc(db, 'reminders', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(
      uid,
      actorName,
      'Prepared Reminder',
      'Reminder',
      `${input.channel} reminder for ${input.patientName} (${input.status})`,
      source,
      input.reminderId
    );
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reminders/${id}`);
  }
}

export async function updateReminder(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Pick<ReminderRecord, 'channel' | 'scheduledFor' | 'message' | 'status' | 'approvedBy'>>,
  actionLabel = 'Updated Reminder'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reminders', docId), {
      ...(updates.channel ? { channel: updates.channel } : {}),
      ...(updates.scheduledFor ? { scheduledFor: sanitizeStr(updates.scheduledFor, 40) } : {}),
      ...(updates.message ? { message: sanitizeStr(updates.message, 500) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.approvedBy !== undefined ? { approvedBy: sanitizeStr(updates.approvedBy, 120) } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, actionLabel, 'Reminder', `Reminder ${docId} set to ${updates.status || 'updated'}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reminders/${docId}`);
  }
}

// Insurance
export async function createInsuranceRecord(
  uid: string,
  actorName: string,
  input: Omit<InsuranceRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('INS');
  try {
    await setDoc(doc(db, 'insuranceRecords', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Added Insurance Policy', 'Insurance', `${input.provider} policy for ${input.patientName}`, 'Manual', input.recordId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `insuranceRecords/${id}`);
  }
}

export async function updateInsuranceRecord(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Omit<InsuranceRecord, 'id' | 'ownerId' | 'recordId' | 'patientName' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'insuranceRecords', docId), {
      ...(updates.provider ? { provider: sanitizeStr(updates.provider, 120) } : {}),
      ...(updates.policyNumber ? { policyNumber: sanitizeStr(updates.policyNumber, 64) } : {}),
      ...(updates.expiryDate ? { expiryDate: sanitizeStr(updates.expiryDate, 10) } : {}),
      ...(updates.verificationStatus ? { verificationStatus: updates.verificationStatus } : {}),
      ...(updates.documentName !== undefined ? { documentName: sanitizeStr(updates.documentName, 180) } : {}),
      ...(updates.coverageSummary !== undefined ? { coverageSummary: sanitizeStr(updates.coverageSummary, 240) } : {}),
      ...(updates.notes !== undefined ? { notes: sanitizeStr(updates.notes, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Insurance Record', 'Insurance', `Policy ${docId} status: ${updates.verificationStatus || 'updated'}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `insuranceRecords/${docId}`);
  }
}

// Billing / Invoices
export async function createInvoice(
  uid: string,
  actorName: string,
  input: Omit<InvoiceRecord, 'id' | 'ownerId' | 'balanceDue' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('INV');
  const amount = Math.max(0, Number(input.amount) || 0);
  const paidAmount = Math.min(amount, Math.max(0, Number(input.paidAmount) || 0));
  const balanceDue = Math.max(0, Number((amount - paidAmount).toFixed(2)));
  try {
    await setDoc(doc(db, 'invoices', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Generated Invoice', 'Billing', `Created ${input.invoiceId} for ${input.patientName} ($${amount.toFixed(2)})`, 'Manual', input.invoiceId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invoices/${id}`);
  }
}

export async function updateInvoice(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Pick<InvoiceRecord, 'serviceDescription' | 'amount' | 'paidAmount' | 'balanceDue' | 'dueDate' | 'status' | 'inquiryNotes'>>,
  source: 'Manual' | 'AI Approved' = 'Manual'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'invoices', docId), {
      ...(updates.serviceDescription ? { serviceDescription: sanitizeStr(updates.serviceDescription, 200) } : {}),
      ...(updates.amount !== undefined ? { amount: Math.max(0, Number(updates.amount)) } : {}),
      ...(updates.paidAmount !== undefined ? { paidAmount: Math.max(0, Number(updates.paidAmount)) } : {}),
      ...(updates.balanceDue !== undefined ? { balanceDue: Math.max(0, Number(updates.balanceDue)) } : {}),
      ...(updates.dueDate ? { dueDate: sanitizeStr(updates.dueDate, 10) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.inquiryNotes !== undefined ? { inquiryNotes: sanitizeStr(updates.inquiryNotes, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Billing Record', 'Billing', `Invoice ${docId} updated (${updates.status || 'notes'})`, source, docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `invoices/${docId}`);
  }
}

// Documents
export async function createDocumentRecord(
  uid: string,
  actorName: string,
  input: Omit<DocumentRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('DOCM');
  try {
    await setDoc(doc(db, 'documents', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Uploaded Document', 'Document', `Uploaded ${input.title} (${input.category})`, 'Manual', input.documentId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `documents/${id}`);
  }
}

export async function updateDocumentRecord(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<Pick<DocumentRecord, 'title' | 'category' | 'relatedPatientName' | 'status' | 'notes'>>
): Promise<void> {
  try {
    await updateDoc(doc(db, 'documents', docId), {
      ...(updates.title ? { title: sanitizeStr(updates.title, 160) } : {}),
      ...(updates.category ? { category: updates.category } : {}),
      ...(updates.relatedPatientName !== undefined ? { relatedPatientName: sanitizeStr(updates.relatedPatientName, 120) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      ...(updates.notes !== undefined ? { notes: sanitizeStr(updates.notes, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Document Status', 'Document', `Document ${docId} set to ${updates.status || 'updated'}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `documents/${docId}`);
  }
}

export async function deleteDocumentRecord(uid: string, actorName: string, docId: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'documents', docId));
    await logActivity(uid, actorName, 'Deleted Document', 'Document', `Removed document ${title}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `documents/${docId}`);
  }
}

// Medical Histories
export async function createMedicalHistory(
  uid: string,
  actorName: string,
  input: Omit<MedicalHistoryRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('HIS');
  try {
    await setDoc(doc(db, 'medicalHistories', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Recorded Medical History', 'MedicalHistory', `Added medical history for ${input.patientName}`, 'Manual', input.historyId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `medicalHistories/${id}`);
  }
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
  try {
    await updateDoc(doc(db, 'medicalHistories', docId), {
      ...(updates.bloodGroup !== undefined ? { bloodGroup: sanitizeStr(updates.bloodGroup, 12) } : {}),
      ...(updates.allergies !== undefined ? { allergies: sanitizeStr(updates.allergies, 300) } : {}),
      ...(updates.chronicConditions !== undefined ? { chronicConditions: sanitizeStr(updates.chronicConditions, 400) } : {}),
      ...(updates.pastSurgeries !== undefined ? { pastSurgeries: sanitizeStr(updates.pastSurgeries, 400) } : {}),
      ...(updates.familyHistory !== undefined ? { familyHistory: sanitizeStr(updates.familyHistory, 400) } : {}),
      ...(updates.clinicalNotes !== undefined ? { clinicalNotes: sanitizeStr(updates.clinicalNotes, 600) } : {}),
      ...(updates.recordedDate ? { recordedDate: sanitizeStr(updates.recordedDate, 10) } : {}),
      ...(updates.recordedBy ? { recordedBy: sanitizeStr(updates.recordedBy, 120) } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Medical History', 'MedicalHistory', `Updated medical history ${docId}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `medicalHistories/${docId}`);
  }
}

export async function deleteMedicalHistory(uid: string, actorName: string, docId: string, patientName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'medicalHistories', docId));
    await logActivity(uid, actorName, 'Deleted Medical History', 'MedicalHistory', `Removed medical history entry for ${patientName}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `medicalHistories/${docId}`);
  }
}

// Medical Reports
export async function createMedicalReport(
  uid: string,
  actorName: string,
  input: Omit<MedicalReportRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('REP');
  try {
    await setDoc(doc(db, 'medicalReports', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Added Medical Report', 'MedicalReport', `${input.title} for ${input.patientName}`, 'Manual', input.reportId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `medicalReports/${id}`);
  }
}

export async function updateMedicalReport(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<
    Pick<MedicalReportRecord, 'doctorName' | 'reportType' | 'title' | 'reportDate' | 'summary' | 'fileName' | 'status'>
  >
): Promise<void> {
  try {
    await updateDoc(doc(db, 'medicalReports', docId), {
      ...(updates.doctorName ? { doctorName: sanitizeStr(updates.doctorName, 120) } : {}),
      ...(updates.reportType ? { reportType: updates.reportType } : {}),
      ...(updates.title ? { title: sanitizeStr(updates.title, 160) } : {}),
      ...(updates.reportDate ? { reportDate: sanitizeStr(updates.reportDate, 10) } : {}),
      ...(updates.summary ? { summary: sanitizeStr(updates.summary, 600) } : {}),
      ...(updates.fileName !== undefined ? { fileName: sanitizeStr(updates.fileName, 180) } : {}),
      ...(updates.status ? { status: updates.status } : {}),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Medical Report', 'MedicalReport', `Updated report ${docId} (${updates.status || 'details'})`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `medicalReports/${docId}`);
  }
}

export async function deleteMedicalReport(uid: string, actorName: string, docId: string, title: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'medicalReports', docId));
    await logActivity(uid, actorName, 'Deleted Medical Report', 'MedicalReport', `Removed medical report ${title}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `medicalReports/${docId}`);
  }
}

// Prescriptions
export async function createPrescription(
  uid: string,
  actorName: string,
  input: Omit<PrescriptionRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = generateSafeDocId('RX');
  const refills = Math.max(0, Math.min(12, Math.round(Number(input.refillsRemaining) || 0)));
  try {
    await setDoc(doc(db, 'prescriptions', id), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Issued Prescription', 'Prescription', `${input.medicationName} (${input.dosage}) for ${input.patientName}`, 'Manual', input.prescriptionId);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `prescriptions/${id}`);
  }
}

export async function updatePrescription(
  uid: string,
  actorName: string,
  docId: string,
  updates: Partial<
    Pick<PrescriptionRecord, 'doctorName' | 'medicationName' | 'dosage' | 'frequency' | 'prescribedDate' | 'refillsRemaining' | 'status' | 'instructions'>
  >
): Promise<void> {
  try {
    await updateDoc(doc(db, 'prescriptions', docId), {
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
      updatedAt: serverTimestamp(),
    });
    await logActivity(uid, actorName, 'Updated Prescription', 'Prescription', `Updated prescription ${docId} (${updates.status || 'details'})`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `prescriptions/${docId}`);
  }
}

export async function deletePrescription(uid: string, actorName: string, docId: string, medicationName: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'prescriptions', docId));
    await logActivity(uid, actorName, 'Deleted Prescription', 'Prescription', `Removed prescription ${medicationName}`, 'Manual', docId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `prescriptions/${docId}`);
  }
}

// AI Messages
export async function saveAiMessage(
  uid: string,
  input: Omit<AiMessageRecord, 'id' | 'ownerId' | 'createdAt' | 'proposedPayload'>
): Promise<string> {
  const id = generateSafeDocId('MSG');
  try {
    await setDoc(doc(db, 'aiMessages', id), {
      ownerId: uid,
      role: input.role,
      content: sanitizeStr(input.content, 4000),
      actionStatus: input.actionStatus,
      ...(input.actionType ? { actionType: sanitizeStr(input.actionType, 64) } : {}),
      ...(input.actionTitle ? { actionTitle: sanitizeStr(input.actionTitle, 160) } : {}),
      ...(input.actionSummary ? { actionSummary: sanitizeStr(input.actionSummary, 400) } : {}),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `aiMessages/${id}`);
  }
}

export async function updateAiMessageActionStatus(
  docId: string,
  status: 'approved' | 'declined'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'aiMessages', docId), {
      actionStatus: status,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `aiMessages/${docId}`);
  }
}

// One-time guarded demo seeding (realistic fictional hospital dataset)
export async function seedDemoHospitalData(uid: string, actorName: string): Promise<void> {
  const settingsRef = doc(db, 'workspaceSettings', uid);
  const settingsSnap = await getDoc(settingsRef);
  if (settingsSnap.exists() && settingsSnap.data()?.demoSeeded === true) {
    return;
  }

  const today = getTodayISO();
  const batch = writeBatch(db);

  const doctorsData = [
    {
      id: 'DOC_SEED_201',
      doctorId: 'DOC-201',
      fullName: 'Dr. Evelyn Reed',
      specialization: 'Cardiology',
      phone: '+1 (555) 210-4410',
      email: 'evelyn.reed@meridianmed.org',
      availabilityStatus: 'Available',
      workingHours: 'Mon–Fri, 08:30–17:00',
      avatarUrl: DOCTOR_AVATARS.cardiology,
    },
    {
      id: 'DOC_SEED_202',
      doctorId: 'DOC-202',
      fullName: 'Dr. Arjun Mehta',
      specialization: 'Neurology',
      phone: '+1 (555) 210-4422',
      email: 'arjun.mehta@meridianmed.org',
      availabilityStatus: 'Available',
      workingHours: 'Mon–Thu, 09:00–17:30',
      avatarUrl: DOCTOR_AVATARS.neurology,
    },
    {
      id: 'DOC_SEED_203',
      doctorId: 'DOC-203',
      fullName: 'Dr. Sarah Lee',
      specialization: 'Pediatrics',
      phone: '+1 (555) 210-4435',
      email: 'sarah.lee@meridianmed.org',
      availabilityStatus: 'In Consultation',
      workingHours: 'Mon–Fri, 08:00–16:00',
      avatarUrl: DOCTOR_AVATARS.pediatrics,
    },
    {
      id: 'DOC_SEED_204',
      doctorId: 'DOC-204',
      fullName: 'Dr. David Adams',
      specialization: 'Orthopedics',
      phone: '+1 (555) 210-4449',
      email: 'david.adams@meridianmed.org',
      availabilityStatus: 'Available',
      workingHours: 'Tue–Sat, 09:00–16:30',
      avatarUrl: DOCTOR_AVATARS.orthopedics,
    },
    {
      id: 'DOC_SEED_205',
      doctorId: 'DOC-205',
      fullName: 'Dr. Hannah Brooks',
      specialization: 'Internal Medicine',
      phone: '+1 (555) 210-4461',
      email: 'hannah.brooks@meridianmed.org',
      availabilityStatus: 'On Leave',
      workingHours: 'Mon–Fri, 09:00–17:00',
      avatarUrl: '',
    },
  ];

  const patientsData = [
    { id: 'PAT_SEED_1001', patientId: 'PAT-1001', fullName: 'Olivia Bennett', phone: '+1 (555) 301-1182', email: 'olivia.bennett@example.org', dateOfBirth: '1988-04-14', registrationDate: offsetDateISO(-18), status: 'Active', insuranceStatus: 'Verified', notes: 'Prefers morning SMS reminders.' },
    { id: 'PAT_SEED_1002', patientId: 'PAT-1002', fullName: 'Marcus Chen', phone: '+1 (555) 301-2419', email: 'marcus.chen@example.org', dateOfBirth: '1976-11-02', registrationDate: offsetDateISO(-14), status: 'Active', insuranceStatus: 'Pending', notes: 'Insurance renewal PDF awaiting verification.' },
    { id: 'PAT_SEED_1003', patientId: 'PAT-1003', fullName: 'Priya Nair', phone: '+1 (555) 301-3390', email: 'priya.nair@example.org', dateOfBirth: '1993-07-21', registrationDate: offsetDateISO(-10), status: 'Active', insuranceStatus: 'Verified', notes: 'Annual executive wellness coordination.' },
    { id: 'PAT_SEED_1004', patientId: 'PAT-1004', fullName: 'Lucas Ramirez', phone: '+1 (555) 301-4520', email: 'lucas.ramirez@example.org', dateOfBirth: '1965-02-08', registrationDate: offsetDateISO(-7), status: 'Active', insuranceStatus: 'Expired', notes: 'Needs updated BlueCross card on file.' },
    { id: 'PAT_SEED_1005', patientId: 'PAT-1005', fullName: 'Sophia Patel', phone: '+1 (555) 301-5688', email: 'sophia.patel@example.org', dateOfBirth: '2018-09-12', registrationDate: offsetDateISO(-4), status: 'Active', insuranceStatus: 'Verified', notes: 'Guardian email: r.patel@example.org' },
    { id: 'PAT_SEED_1006', patientId: 'PAT-1006', fullName: 'Nathaniel Cole', phone: '+1 (555) 301-6704', email: 'nathan.cole@example.org', dateOfBirth: '1981-12-30', registrationDate: offsetDateISO(-2), status: 'Active', insuranceStatus: 'Verified', notes: 'Post-op scheduling follow-up.' },
    { id: 'PAT_SEED_1007', patientId: 'PAT-1007', fullName: 'Grace Kim', phone: '+1 (555) 301-7891', email: 'grace.kim@example.org', dateOfBirth: '1990-06-19', registrationDate: today, status: 'Active', insuranceStatus: 'Pending', notes: 'New outpatient intake completed today.' },
  ];

  const appointmentsData = [
    { id: 'APT_SEED_301', appointmentId: 'APT-301', patientDocId: 'PAT_SEED_1001', patientName: 'Olivia Bennett', doctorDocId: 'DOC_SEED_201', doctorName: 'Dr. Evelyn Reed', specialization: 'Cardiology', date: today, time: '09:30', durationMinutes: 30, reason: 'Routine cardiology follow-up check-in', status: 'Completed' },
    { id: 'APT_SEED_302', appointmentId: 'APT-302', patientDocId: 'PAT_SEED_1002', patientName: 'Marcus Chen', doctorDocId: 'DOC_SEED_202', doctorName: 'Dr. Arjun Mehta', specialization: 'Neurology', date: today, time: '11:00', durationMinutes: 45, reason: 'Consultation review and intake packet', status: 'Scheduled' },
    { id: 'APT_SEED_303', appointmentId: 'APT-303', patientDocId: 'PAT_SEED_1005', patientName: 'Sophia Patel', doctorDocId: 'DOC_SEED_203', doctorName: 'Dr. Sarah Lee', specialization: 'Pediatrics', date: today, time: '13:30', durationMinutes: 30, reason: 'School wellness clearance paperwork', status: 'Scheduled' },
    { id: 'APT_SEED_304', appointmentId: 'APT-304', patientDocId: 'PAT_SEED_1006', patientName: 'Nathaniel Cole', doctorDocId: 'DOC_SEED_204', doctorName: 'Dr. David Adams', specialization: 'Orthopedics', date: today, time: '15:00', durationMinutes: 30, reason: 'Scheduling follow-up visit', status: 'Pending' },
    { id: 'APT_SEED_305', appointmentId: 'APT-305', patientDocId: 'PAT_SEED_1003', patientName: 'Priya Nair', doctorDocId: 'DOC_SEED_201', doctorName: 'Dr. Evelyn Reed', specialization: 'Cardiology', date: offsetDateISO(1), time: '10:00', durationMinutes: 30, reason: 'Preventive wellness screening', status: 'Scheduled' },
    { id: 'APT_SEED_306', appointmentId: 'APT-306', patientDocId: 'PAT_SEED_1004', patientName: 'Lucas Ramirez', doctorDocId: 'DOC_SEED_204', doctorName: 'Dr. David Adams', specialization: 'Orthopedics', date: offsetDateISO(-1), time: '14:00', durationMinutes: 30, reason: 'Insurance re-verification consult', status: 'Cancelled' },
    { id: 'APT_SEED_307', appointmentId: 'APT-307', patientDocId: 'PAT_SEED_1007', patientName: 'Grace Kim', doctorDocId: 'DOC_SEED_202', doctorName: 'Dr. Arjun Mehta', specialization: 'Neurology', date: offsetDateISO(2), time: '09:00', durationMinutes: 30, reason: 'New patient administrative intake', status: 'Pending' },
  ];

  const remindersData = [
    { id: 'REM_SEED_401', reminderId: 'REM-401', appointmentId: 'APT-302', patientName: 'Marcus Chen', doctorName: 'Dr. Arjun Mehta', channel: 'SMS', scheduledFor: `${today} 08:30`, message: 'Reminder: Your appointment with Dr. Arjun Mehta is scheduled today at 11:00 AM at Meridian General.', status: 'Sent', approvedBy: actorName },
    { id: 'REM_SEED_402', reminderId: 'REM-402', appointmentId: 'APT-303', patientName: 'Sophia Patel', doctorName: 'Dr. Sarah Lee', channel: 'Email', scheduledFor: `${today} 10:00`, message: 'Friendly reminder for Sophia Patel’s Pediatrics visit today at 1:30 PM. Please bring immunization records.', status: 'Pending', approvedBy: '' },
    { id: 'REM_SEED_403', reminderId: 'REM-403', appointmentId: 'APT-305', patientName: 'Priya Nair', doctorName: 'Dr. Evelyn Reed', channel: 'SMS', scheduledFor: `${offsetDateISO(1)} 07:30`, message: 'Reminder: Cardiology check-in tomorrow at 10:00 AM with Dr. Evelyn Reed.', status: 'Approved', approvedBy: actorName },
    { id: 'REM_SEED_404', reminderId: 'REM-404', appointmentId: 'APT-306', patientName: 'Lucas Ramirez', doctorName: 'Dr. David Adams', channel: 'Phone', scheduledFor: `${offsetDateISO(-1)} 09:00`, message: 'Follow-up call to reschedule canceled Orthopedics visit and update insurance card.', status: 'Failed', approvedBy: actorName },
  ];

  const insuranceData = [
    { id: 'INS_SEED_501', recordId: 'INS-501', patientName: 'Olivia Bennett', provider: 'Aetna Health', policyNumber: 'AET-88412-90', expiryDate: offsetDateISO(180), verificationStatus: 'Verified', documentName: 'aetna_card_bennett.pdf', coverageSummary: 'PPO Gold · Outpatient 80/20', notes: 'Verified for fiscal year.' },
    { id: 'INS_SEED_502', recordId: 'INS-502', patientName: 'Marcus Chen', provider: 'UnitedHealthcare', policyNumber: 'UHC-55209-44', expiryDate: offsetDateISO(18), verificationStatus: 'Pending', documentName: 'uhc_front_chen.pdf', coverageSummary: 'Choice Plus · Renewal review', notes: 'Back of card scan pending upload.' },
    { id: 'INS_SEED_503', recordId: 'INS-503', patientName: 'Lucas Ramirez', provider: 'BlueCross Shield', policyNumber: 'BCB-33108-12', expiryDate: offsetDateISO(-5), verificationStatus: 'Expired', documentName: 'bluecross_2025_ramirez.pdf', coverageSummary: 'HMO Standard', notes: 'Patient contacted for updated card.' },
    { id: 'INS_SEED_504', recordId: 'INS-504', patientName: 'Grace Kim', provider: 'Cigna Care', policyNumber: 'CIG-77904-61', expiryDate: offsetDateISO(12), verificationStatus: 'Incomplete', documentName: 'cigna_intake_kim.pdf', coverageSummary: 'Open Access Plus', notes: 'Missing subscriber authorization signature.' },
  ];

  const invoicesData = [
    { id: 'INV_SEED_601', invoiceId: 'INV-601', patientName: 'Olivia Bennett', serviceDescription: 'Cardiology Outpatient Consultation', amount: 320, paidAmount: 320, balanceDue: 0, dueDate: offsetDateISO(-5), status: 'Paid', inquiryNotes: '' },
    { id: 'INV_SEED_602', invoiceId: 'INV-602', patientName: 'Marcus Chen', serviceDescription: 'Neurology Diagnostic Admin Coordination', amount: 540, paidAmount: 200, balanceDue: 340, dueDate: offsetDateISO(10), status: 'Pending', inquiryNotes: '' },
    { id: 'INV_SEED_603', invoiceId: 'INV-603', patientName: 'Lucas Ramirez', serviceDescription: 'Orthopedic Facility Assessment Fee', amount: 410, paidAmount: 0, balanceDue: 410, dueDate: offsetDateISO(-12), status: 'Overdue', inquiryNotes: 'Second statement mailed.' },
    { id: 'INV_SEED_604', invoiceId: 'INV-604', patientName: 'Priya Nair', serviceDescription: 'Preventive Wellness Administrative Panel', amount: 280, paidAmount: 100, balanceDue: 180, dueDate: offsetDateISO(6), status: 'Inquiry Open', inquiryNotes: 'Patient requested itemized insurance co-pay breakdown.' },
    { id: 'INV_SEED_605', invoiceId: 'INV-605', patientName: 'Nathaniel Cole', serviceDescription: 'Post-Procedure Follow-up Coordination', amount: 625, paidAmount: 625, balanceDue: 0, dueDate: offsetDateISO(-2), status: 'Paid', inquiryNotes: '' },
  ];

  const documentsData = [
    { id: 'DOCM_SEED_701', documentId: 'DOC-701', title: 'Patient Intake & Consent Packet', category: 'Patient', relatedPatientName: 'Grace Kim', fileName: 'grace_kim_intake_2026.pdf', mimeType: 'application/pdf', sizeLabel: '420 KB', status: 'Pending Review', uploadedBy: actorName, notes: 'Awaiting front-desk review.' },
    { id: 'DOCM_SEED_702', documentId: 'DOC-702', title: 'Aetna PPO Verification Letter', category: 'Insurance', relatedPatientName: 'Olivia Bennett', fileName: 'aetna_verification_bennett.pdf', mimeType: 'application/pdf', sizeLabel: '285 KB', status: 'Verified', uploadedBy: actorName, notes: 'Matched to policy AET-88412-90.' },
    { id: 'DOCM_SEED_703', documentId: 'DOC-703', title: 'Itemized Co-Pay Statement', category: 'Billing', relatedPatientName: 'Priya Nair', fileName: 'invoice_604_breakdown.pdf', mimeType: 'application/pdf', sizeLabel: '190 KB', status: 'Pending Review', uploadedBy: actorName, notes: 'Prepared for open billing inquiry.' },
    { id: 'DOCM_SEED_704', documentId: 'DOC-704', title: 'Outpatient Scheduling Policy Guide', category: 'Administrative', relatedPatientName: 'Hospital Operations', fileName: 'meridian_scheduling_sop_v3.pdf', mimeType: 'application/pdf', sizeLabel: '1.1 MB', status: 'Verified', uploadedBy: actorName, notes: 'Approved operations reference.' },
  ];

  for (const d of doctorsData) {
    const { id, ...rest } = d;
    batch.set(doc(db, 'doctors', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    batch.set(doc(db, 'publicDoctors', id), {
      ownerId: uid,
      doctorId: rest.doctorId,
      fullName: rest.fullName,
      specialization: rest.specialization,
      availabilityStatus: rest.availabilityStatus,
      workingHours: rest.workingHours,
      avatarUrl: rest.avatarUrl,
      updatedAt: serverTimestamp(),
    });
  }
  for (const p of patientsData) {
    const { id, ...rest } = p;
    batch.set(doc(db, 'patients', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  for (const a of appointmentsData) {
    const { id, ...rest } = a;
    batch.set(doc(db, 'appointments', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
    if (rest.status !== 'Cancelled') {
      batch.set(doc(db, 'bookedSlots', `SLOT_${id}`), {
        doctorDocId: rest.doctorDocId,
        date: rest.date,
        time: rest.time,
        durationMinutes: rest.durationMinutes,
        bookedByUid: uid,
        appointmentDocId: id,
        updatedAt: serverTimestamp(),
      });
    }
  }
  for (const r of remindersData) {
    const { id, ...rest } = r;
    batch.set(doc(db, 'reminders', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  for (const ins of insuranceData) {
    const { id, ...rest } = ins;
    batch.set(doc(db, 'insuranceRecords', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  for (const inv of invoicesData) {
    const { id, ...rest } = inv;
    batch.set(doc(db, 'invoices', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  const medicalHistoriesData = [
    { id: 'HIS_SEED_801', historyId: 'HIS-801', patientDocId: 'PAT_SEED_1001', patientName: 'Olivia Bennett', bloodGroup: 'O+', allergies: 'Penicillin (mild rash)', chronicConditions: 'Mild seasonal asthma', pastSurgeries: 'Appendectomy (2014)', familyHistory: 'Hypertension (paternal)', clinicalNotes: 'Routine annual spirometry stable.', recordedDate: offsetDateISO(-18), recordedBy: 'Dr. Evelyn Reed' },
    { id: 'HIS_SEED_802', historyId: 'HIS-802', patientDocId: 'PAT_SEED_1002', patientName: 'Marcus Chen', bloodGroup: 'A+', allergies: 'None reported', chronicConditions: 'Migraine with aura', pastSurgeries: 'None', familyHistory: 'Type 2 Diabetes (maternal)', clinicalNotes: 'Tracking frequency in outpatient neurology clinic.', recordedDate: offsetDateISO(-14), recordedBy: 'Dr. Arjun Mehta' },
    { id: 'HIS_SEED_803', historyId: 'HIS-803', patientDocId: 'PAT_SEED_1006', patientName: 'Nathaniel Cole', bloodGroup: 'B+', allergies: 'Sulfa drugs', chronicConditions: 'Osteoarthritis (right knee)', pastSurgeries: 'Arthroscopic meniscus repair (2025)', familyHistory: 'Coronary artery disease', clinicalNotes: 'Completed physical therapy Phase II.', recordedDate: offsetDateISO(-2), recordedBy: 'Dr. David Adams' },
  ];

  const medicalReportsData = [
    { id: 'REP_SEED_901', reportId: 'REP-901', patientDocId: 'PAT_SEED_1001', patientName: 'Olivia Bennett', doctorName: 'Dr. Evelyn Reed', reportType: 'Cardiology ECG', title: '12-Lead Resting ECG & Lipid Profile', reportDate: offsetDateISO(-3), summary: 'Normal sinus rhythm (68 bpm). Total cholesterol and LDL within optimal outpatient range.', fileName: 'bennett_ecg_lipid_panel.pdf', status: 'Finalized' },
    { id: 'REP_SEED_902', reportId: 'REP-902', patientDocId: 'PAT_SEED_1002', patientName: 'Marcus Chen', doctorName: 'Dr. Arjun Mehta', reportType: 'Radiology / Imaging', title: 'Cranial MRI Outpatient Screening', reportDate: offsetDateISO(-1), summary: 'No acute intracranial abnormality identified. Radiology review signed off for follow-up.', fileName: 'chen_mri_neurology.pdf', status: 'Finalized' },
    { id: 'REP_SEED_903', reportId: 'REP-903', patientDocId: 'PAT_SEED_1007', patientName: 'Grace Kim', doctorName: 'Dr. Arjun Mehta', reportType: 'Lab Panel', title: 'Comprehensive Metabolic & CBC Panel', reportDate: today, summary: 'Baseline outpatient lab intake awaiting final physician sign-off.', fileName: 'kim_cbc_metabolic.pdf', status: 'Pending Review' },
  ];

  const prescriptionsData = [
    { id: 'RX_SEED_951', prescriptionId: 'RX-951', patientDocId: 'PAT_SEED_1001', patientName: 'Olivia Bennett', doctorName: 'Dr. Evelyn Reed', medicationName: 'Albuterol Sulfate HFA', dosage: '90 mcg/actuation', frequency: '2 puffs every 6 hours as needed', prescribedDate: offsetDateISO(-10), refillsRemaining: 3, status: 'Active', instructions: 'Use prior to exercise or shortness of breath.' },
    { id: 'RX_SEED_952', prescriptionId: 'RX-952', patientDocId: 'PAT_SEED_1002', patientName: 'Marcus Chen', doctorName: 'Dr. Arjun Mehta', medicationName: 'Sumatriptan Succinate', dosage: '50 mg tablet', frequency: 'At migraine onset (max 200 mg/24h)', prescribedDate: offsetDateISO(-6), refillsRemaining: 2, status: 'Active', instructions: 'Take with water at earliest onset of aura.' },
    { id: 'RX_SEED_953', prescriptionId: 'RX-953', patientDocId: 'PAT_SEED_1006', patientName: 'Nathaniel Cole', doctorName: 'Dr. David Adams', medicationName: 'Naproxen Sodium', dosage: '220 mg tablet', frequency: 'Every 12 hours with food', prescribedDate: offsetDateISO(-2), refillsRemaining: 1, status: 'Active', instructions: 'Short-term post-op joint comfort regimen.' },
  ];

  for (const dm of documentsData) {
    const { id, ...rest } = dm;
    batch.set(doc(db, 'documents', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  for (const mh of medicalHistoriesData) {
    const { id, ...rest } = mh;
    batch.set(doc(db, 'medicalHistories', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  for (const mr of medicalReportsData) {
    const { id, ...rest } = mr;
    batch.set(doc(db, 'medicalReports', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }
  for (const rx of prescriptionsData) {
    const { id, ...rest } = rx;
    batch.set(doc(db, 'prescriptions', id), { ...rest, ownerId: uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  }

  batch.set(doc(db, 'activityLogs', 'LOG_SEED_001'), {
    ownerId: uid,
    actorName,
    action: 'Loaded Fictional Demo Dataset',
    entityType: 'Workspace',
    entityId: 'DEMO',
    source: 'Manual',
    details: 'Initialized 7 patients, 5 doctors, 7 appointments, 4 reminders, 4 insurance policies, 5 invoices, and 4 documents.',
    createdAt: serverTimestamp(),
  });

  batch.set(
    settingsRef,
    {
      ownerId: uid,
      apiBaseUrl: 'http://127.0.0.1:8000',
      aiMode: 'gemini_proxy',
      demoSeeded: true,
      facilityName: 'Meridian General Medical Center',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch_seed_demo');
  }
}

// ======================================================
// Patient Self-Service Portal APIs
// ======================================================

const DEFAULT_BOOKING_DOCTORS: Omit<PublicDoctorRecord, 'updatedAt'>[] = [
  {
    id: 'DOC_SEED_201',
    ownerId: 'DIRECTORY',
    doctorId: 'DOC-201',
    fullName: 'Dr. Evelyn Reed',
    specialization: 'Cardiology',
    availabilityStatus: 'Available',
    workingHours: 'Mon–Fri, 08:30–17:00',
    avatarUrl: DOCTOR_AVATARS.cardiology,
  },
  {
    id: 'DOC_SEED_202',
    ownerId: 'DIRECTORY',
    doctorId: 'DOC-202',
    fullName: 'Dr. Arjun Mehta',
    specialization: 'Neurology',
    availabilityStatus: 'Available',
    workingHours: 'Mon–Thu, 09:00–17:30',
    avatarUrl: DOCTOR_AVATARS.neurology,
  },
  {
    id: 'DOC_SEED_203',
    ownerId: 'DIRECTORY',
    doctorId: 'DOC-203',
    fullName: 'Dr. Sarah Lee',
    specialization: 'Pediatrics',
    availabilityStatus: 'In Consultation',
    workingHours: 'Mon–Fri, 08:00–16:00',
    avatarUrl: DOCTOR_AVATARS.pediatrics,
  },
  {
    id: 'DOC_SEED_204',
    ownerId: 'DIRECTORY',
    doctorId: 'DOC-204',
    fullName: 'Dr. David Adams',
    specialization: 'Orthopedics',
    availabilityStatus: 'Available',
    workingHours: 'Tue–Sat, 09:00–16:30',
    avatarUrl: DOCTOR_AVATARS.orthopedics,
  },
];

export async function listPublicDoctors(): Promise<PublicDoctorRecord[]> {
  try {
    const q = query(collection(db, 'publicDoctors'), limit(60));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_BOOKING_DOCTORS.map((d) => ({ ...d, updatedAt: null }));
    }
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<PublicDoctorRecord, 'id'>) } as PublicDoctorRecord)
    );
  } catch {
    return DEFAULT_BOOKING_DOCTORS.map((d) => ({ ...d, updatedAt: null }));
  }
}

export async function listBookedSlots(): Promise<BookedSlotRecord[]> {
  try {
    const q = query(collection(db, 'bookedSlots'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<BookedSlotRecord, 'id'>) } as BookedSlotRecord)
    );
  } catch {
    return [];
  }
}

export async function listPatientAppointments(uid: string): Promise<AppointmentRecord[]> {
  try {
    const q = query(
      collection(db, 'appointments'),
      where('patientUid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<AppointmentRecord, 'id'>) } as AppointmentRecord)
    );
    return list.sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'appointments');
  }
}

export async function getPatientSelfProfile(
  uid: string,
  fallbackName: string,
  fallbackEmail: string
): Promise<PatientSelfProfile> {
  const path = `patientProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'patientProfiles', uid));
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<PatientSelfProfile, 'id'>) };
    }
    return {
      id: uid,
      uid,
      fullName: fallbackName || 'Patient',
      email: fallbackEmail || '',
      phone: '',
      dateOfBirth: '',
      insuranceProvider: '',
      policyNumber: '',
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function savePatientSelfProfile(
  uid: string,
  input: Omit<PatientSelfProfile, 'id' | 'uid' | 'updatedAt'>
): Promise<void> {
  const path = `patientProfiles/${uid}`;
  const ref = doc(db, 'patientProfiles', uid);
  try {
    const existing = await getDoc(ref);
    const payload = {
      uid,
      fullName: sanitizeStr(input.fullName, 120),
      email: sanitizeStr(input.email, 180),
      phone: sanitizeStr(input.phone, 32),
      dateOfBirth: sanitizeStr(input.dateOfBirth, 10),
      insuranceProvider: sanitizeStr(input.insuranceProvider || '', 120),
      policyNumber: sanitizeStr(input.policyNumber || '', 64),
      updatedAt: serverTimestamp(),
    };
    if (existing.exists()) {
      await updateDoc(ref, {
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        dateOfBirth: payload.dateOfBirth,
        insuranceProvider: payload.insuranceProvider,
        policyNumber: payload.policyNumber,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function bookPatientAppointment(
  uid: string,
  patientName: string,
  doctor: PublicDoctorRecord,
  date: string,
  time: string,
  reason: string
): Promise<string> {
  const apptDocId = generateSafeDocId('APT');
  const slotDocId = `SLOT_${apptDocId}`;
  const code = `APT-${Math.floor(600 + Math.random() * 399)}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'appointments', apptDocId), {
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'bookedSlots', slotDocId), {
      doctorDocId: sanitizeStr(doctor.id, 128),
      date: sanitizeStr(date, 10),
      time: sanitizeStr(time, 5),
      durationMinutes: 30,
      bookedByUid: uid,
      appointmentDocId: apptDocId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await createReminder(uid, patientName, {
      reminderId: `REM-${Math.floor(600 + Math.random() * 399)}`,
      appointmentId: code,
      patientName,
      doctorName: doctor.fullName,
      channel: 'Email',
      scheduledFor: `${date} 08:00`,
      message: `Your appointment request with ${doctor.fullName} on ${date} at ${time} has been received.`,
      status: 'Pending',
      approvedBy: '',
    });

    await logActivity(
      uid,
      patientName,
      'Patient Booked Appointment',
      'Appointment',
      `${patientName} requested ${doctor.fullName} on ${date} at ${time}`,
      'Manual',
      code
    );
    return apptDocId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${apptDocId}`);
  }
}

export async function cancelPatientAppointment(
  uid: string,
  patientName: string,
  appt: AppointmentRecord
): Promise<void> {
  try {
    await updateDoc(doc(db, 'appointments', appt.id), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    try {
      await deleteDoc(doc(db, 'bookedSlots', `SLOT_${appt.id}`));
    } catch {
      // Slot might not exist for legacy entries
    }
    await logActivity(
      uid,
      patientName,
      'Patient Cancelled Appointment',
      'Appointment',
      `Cancelled ${appt.appointmentId} with ${appt.doctorName}`,
      'Manual',
      appt.appointmentId
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appt.id}`);
  }
}
