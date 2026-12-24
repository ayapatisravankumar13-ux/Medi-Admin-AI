import { getTodayISO, offsetDateISO } from '../types/models';

export interface DemoDoctorPreview {
  id: string;
  doctorId: string;
  fullName: string;
  specialization: string;
  availabilityStatus: 'Available' | 'In Consultation' | 'On Leave';
  workingHours: string;
  todaySlotsOpen: number;
}

export interface DemoAppointmentPreview {
  id: string;
  appointmentId: string;
  patientName: string;
  doctorName: string;
  department: string;
  time: string;
  status: 'Scheduled' | 'Completed' | 'Pending' | 'Cancelled';
}

export interface DemoDepartmentStat {
  department: string;
  patients: number;
  appointmentsToday: number;
  availableDoctors: number;
  utilizationRate: number;
}

export interface DemoActivityPreview {
  id: string;
  action: string;
  entityType: string;
  details: string;
  source: string;
  timeLabel: string;
}

export interface DemoPatientSummary {
  id: string;
  patientCode: string;
  displayLabel: string;
  department: string;
  registeredDate: string;
  visitType: string;
}

export function getDemoDashboardData() {
  const today = getTodayISO();

  return {
    today,
    isDemo: true as const,
    kpis: {
      totalPatients: 1284,
      todaysAppointments: 38,
      availableDoctors: 14,
      totalDoctors: 18,
      pendingAppointments: 9,
      completedAppointments: 24,
      pendingPaymentsAmount: 14820,
    },
    patientStatistics: [
      { month: 'Jul', totalPatients: 940, newIntakes: 112 },
      { month: 'Aug', totalPatients: 1005, newIntakes: 128 },
      { month: 'Sep', totalPatients: 1072, newIntakes: 119 },
      { month: 'Oct', totalPatients: 1148, newIntakes: 141 },
      { month: 'Nov', totalPatients: 1216, newIntakes: 135 },
      { month: 'Dec', totalPatients: 1284, newIntakes: 149 },
    ],
    appointmentAnalytics: [
      { day: offsetDateISO(-5).slice(5), Scheduled: 32, Completed: 29, Pending: 3 },
      { day: offsetDateISO(-4).slice(5), Scheduled: 36, Completed: 33, Pending: 3 },
      { day: offsetDateISO(-3).slice(5), Scheduled: 29, Completed: 27, Pending: 2 },
      { day: offsetDateISO(-2).slice(5), Scheduled: 41, Completed: 37, Pending: 4 },
      { day: offsetDateISO(-1).slice(5), Scheduled: 35, Completed: 31, Pending: 4 },
      { day: 'Today', Scheduled: 38, Completed: 24, Pending: 9 },
      { day: offsetDateISO(1).slice(5), Scheduled: 34, Completed: 0, Pending: 11 },
    ],
    statusDistribution: [
      { name: 'Completed', value: 24 },
      { name: 'Scheduled', value: 18 },
      { name: 'Pending', value: 9 },
      { name: 'Cancelled', value: 3 },
    ],
    departmentStatistics: [
      { department: 'Cardiology', patients: 312, appointmentsToday: 9, availableDoctors: 3, utilizationRate: 88 },
      { department: 'Neurology', patients: 228, appointmentsToday: 7, availableDoctors: 3, utilizationRate: 82 },
      { department: 'Pediatrics', patients: 294, appointmentsToday: 10, availableDoctors: 4, utilizationRate: 91 },
      { department: 'Orthopedics', patients: 246, appointmentsToday: 7, availableDoctors: 2, utilizationRate: 79 },
      { department: 'Internal Med', patients: 204, appointmentsToday: 5, availableDoctors: 2, utilizationRate: 74 },
    ] as DemoDepartmentStat[],
    monthlyRevenue: [
      { month: 'Jul', revenue: 48200 },
      { month: 'Aug', revenue: 52400 },
      { month: 'Sep', revenue: 50900 },
      { month: 'Oct', revenue: 58300 },
      { month: 'Nov', revenue: 61750 },
      { month: 'Dec', revenue: 64900 },
    ],
    availableDoctors: [
      {
        id: 'DEMO_DOC_1',
        doctorId: 'DEMO-DOC-01',
        fullName: 'Dr. Clara Vance (Sample)',
        specialization: 'Cardiology',
        availabilityStatus: 'Available',
        workingHours: '08:30 – 17:00',
        todaySlotsOpen: 4,
      },
      {
        id: 'DEMO_DOC_2',
        doctorId: 'DEMO-DOC-02',
        fullName: 'Dr. Julian Park (Sample)',
        specialization: 'Neurology',
        availabilityStatus: 'Available',
        workingHours: '09:00 – 17:30',
        todaySlotsOpen: 3,
      },
      {
        id: 'DEMO_DOC_3',
        doctorId: 'DEMO-DOC-03',
        fullName: 'Dr. Nadia Morales (Sample)',
        specialization: 'Pediatrics',
        availabilityStatus: 'In Consultation',
        workingHours: '08:00 – 16:00',
        todaySlotsOpen: 2,
      },
      {
        id: 'DEMO_DOC_4',
        doctorId: 'DEMO-DOC-04',
        fullName: 'Dr. Owen Fletcher (Sample)',
        specialization: 'Orthopedics',
        availabilityStatus: 'Available',
        workingHours: '09:00 – 16:30',
        todaySlotsOpen: 5,
      },
      {
        id: 'DEMO_DOC_5',
        doctorId: 'DEMO-DOC-05',
        fullName: 'Dr. Priya Raman (Sample)',
        specialization: 'Internal Medicine',
        availabilityStatus: 'On Leave',
        workingHours: 'Returns Tomorrow',
        todaySlotsOpen: 0,
      },
    ] as DemoDoctorPreview[],
    todaysAppointments: [
      {
        id: 'DEMO_APT_1',
        appointmentId: 'DEMO-APT-401',
        patientName: 'Sample Patient #104 (Demo)',
        doctorName: 'Dr. Clara Vance',
        department: 'Cardiology',
        time: '09:00',
        status: 'Completed',
      },
      {
        id: 'DEMO_APT_2',
        appointmentId: 'DEMO-APT-402',
        patientName: 'Sample Patient #118 (Demo)',
        doctorName: 'Dr. Julian Park',
        department: 'Neurology',
        time: '10:30',
        status: 'Scheduled',
      },
      {
        id: 'DEMO_APT_3',
        appointmentId: 'DEMO-APT-403',
        patientName: 'Sample Patient #127 (Demo)',
        doctorName: 'Dr. Nadia Morales',
        department: 'Pediatrics',
        time: '13:15',
        status: 'Pending',
      },
      {
        id: 'DEMO_APT_4',
        appointmentId: 'DEMO-APT-404',
        patientName: 'Sample Patient #132 (Demo)',
        doctorName: 'Dr. Owen Fletcher',
        department: 'Orthopedics',
        time: '14:45',
        status: 'Scheduled',
      },
      {
        id: 'DEMO_APT_5',
        appointmentId: 'DEMO-APT-405',
        patientName: 'Sample Patient #141 (Demo)',
        doctorName: 'Dr. Clara Vance',
        department: 'Cardiology',
        time: '16:00',
        status: 'Pending',
      },
    ] as DemoAppointmentPreview[],
    recentRegistrations: [
      {
        id: 'DEMO_PAT_1',
        patientCode: 'DEMO-1041',
        displayLabel: 'Fictional Outpatient Intake A',
        department: 'Cardiology',
        registeredDate: today,
        visitType: 'Outpatient Consultation',
      },
      {
        id: 'DEMO_PAT_2',
        patientCode: 'DEMO-1042',
        displayLabel: 'Fictional Outpatient Intake B',
        department: 'Pediatrics',
        registeredDate: today,
        visitType: 'Annual Wellness Check',
      },
      {
        id: 'DEMO_PAT_3',
        patientCode: 'DEMO-1043',
        displayLabel: 'Fictional Outpatient Intake C',
        department: 'Neurology',
        registeredDate: offsetDateISO(-1),
        visitType: 'Diagnostic Follow-Up',
      },
      {
        id: 'DEMO_PAT_4',
        patientCode: 'DEMO-1044',
        displayLabel: 'Fictional Outpatient Intake D',
        department: 'Orthopedics',
        registeredDate: offsetDateISO(-2),
        visitType: 'Rehabilitation Assessment',
      },
    ] as DemoPatientSummary[],
    recentActivity: [
      {
        id: 'DEMO_ACT_1',
        action: 'Outpatient Slot Confirmed',
        entityType: 'Scheduling',
        details: 'Cardiology morning clinic schedule balanced across 3 physicians (Demo)',
        source: 'DEMO DATA',
        timeLabel: '12m ago',
      },
      {
        id: 'DEMO_ACT_2',
        action: 'Diagnostic Queue Updated',
        entityType: 'Reports',
        details: '2 sample lab summaries finalized for outpatient review (Demo)',
        source: 'DEMO DATA',
        timeLabel: '34m ago',
      },
      {
        id: 'DEMO_ACT_3',
        action: 'Department Roster Synced',
        entityType: 'Doctors',
        details: 'Pediatrics & Orthopedics afternoon slots published (Demo)',
        source: 'DEMO DATA',
        timeLabel: '1h ago',
      },
      {
        id: 'DEMO_ACT_4',
        action: 'Reminder Batch Prepared',
        entityType: 'Reminders',
        details: 'Next-day SMS appointment reminders queued for review (Demo)',
        source: 'DEMO DATA',
        timeLabel: '2h ago',
      },
    ] as DemoActivityPreview[],
  };
}
