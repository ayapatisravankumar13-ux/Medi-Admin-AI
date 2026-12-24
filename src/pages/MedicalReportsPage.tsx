import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  FileText,
  Pill,
  Eye,
  Pencil,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  StatusLabel,
  Modal,
  ConfirmDialog,
  EmptyState,
  SkeletonRows,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import {
  createMedicalReport,
  updateMedicalReport,
  deleteMedicalReport,
  createPrescription,
  updatePrescription,
  deletePrescription,
} from '../services/dataService';
import {
  MedicalReportRecord,
  MedicalReportType,
  MedicalReportStatus,
  PrescriptionRecord,
  PrescriptionStatus,
  PATTERNS,
  FIELD_LIMITS,
  getTodayISO,
} from '../types/models';

const REPORT_TYPES: MedicalReportType[] = [
  'Lab Panel',
  'Radiology / Imaging',
  'Cardiology ECG',
  'Pathology',
  'Discharge Summary',
];

export const MedicalReportsPage: React.FC = () => {
  const {
    patients,
    doctors,
    medicalReports,
    prescriptions,
    loadingData,
    firebaseUser,
    profile,
    refreshData,
    pushToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'reports' | 'prescriptions'>('reports');
  const [search, setSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState<'All' | MedicalReportStatus>('All');
  const [rxStatusFilter, setRxStatusFilter] = useState<'All' | PrescriptionStatus>('All');

  // Report modal state
  const [reportFormOpen, setReportFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<MedicalReportRecord | null>(null);
  const [viewingReport, setViewingReport] = useState<MedicalReportRecord | null>(null);
  const [deletingReport, setDeletingReport] = useState<MedicalReportRecord | null>(null);
  const [reportForm, setReportForm] = useState({
    reportId: '',
    patientName: '',
    doctorName: '',
    reportType: 'Lab Panel' as MedicalReportType,
    title: '',
    reportDate: getTodayISO(),
    summary: '',
    fileName: '',
    status: 'Pending Review' as MedicalReportStatus,
  });

  // Prescription modal state
  const [rxFormOpen, setRxFormOpen] = useState(false);
  const [editingRx, setEditingRx] = useState<PrescriptionRecord | null>(null);
  const [deletingRx, setDeletingRx] = useState<PrescriptionRecord | null>(null);
  const [rxForm, setRxForm] = useState({
    prescriptionId: '',
    patientName: '',
    doctorName: '',
    medicationName: '',
    dosage: '',
    frequency: '',
    prescribedDate: getTodayISO(),
    refillsRemaining: 2,
    status: 'Active' as PrescriptionStatus,
    instructions: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medicalReports.filter((r) => {
      const matchQ =
        !q ||
        r.patientName.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.reportId.toLowerCase().includes(q) ||
        r.doctorName.toLowerCase().includes(q);
      const matchStatus = reportStatusFilter === 'All' || r.status === reportStatusFilter;
      return matchQ && matchStatus;
    });
  }, [medicalReports, search, reportStatusFilter]);

  const filteredPrescriptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prescriptions.filter((rx) => {
      const matchQ =
        !q ||
        rx.patientName.toLowerCase().includes(q) ||
        rx.medicationName.toLowerCase().includes(q) ||
        rx.prescriptionId.toLowerCase().includes(q) ||
        rx.doctorName.toLowerCase().includes(q);
      const matchStatus = rxStatusFilter === 'All' || rx.status === rxStatusFilter;
      return matchQ && matchStatus;
    });
  }, [prescriptions, search, rxStatusFilter]);

  const openCreateReport = () => {
    setEditingReport(null);
    setReportForm({
      reportId: `REP-${Math.floor(100 + Math.random() * 899)}`,
      patientName: patients[0]?.fullName || '',
      doctorName: doctors[0]?.fullName || '',
      reportType: 'Lab Panel',
      title: '',
      reportDate: getTodayISO(),
      summary: '',
      fileName: '',
      status: 'Pending Review',
    });
    setErrors({});
    setReportFormOpen(true);
  };

  const openEditReport = (r: MedicalReportRecord) => {
    setEditingReport(r);
    setReportForm({
      reportId: r.reportId,
      patientName: r.patientName,
      doctorName: r.doctorName,
      reportType: r.reportType,
      title: r.title,
      reportDate: r.reportDate,
      summary: r.summary,
      fileName: r.fileName || '',
      status: r.status,
    });
    setErrors({});
    setReportFormOpen(true);
  };

  const openCreateRx = () => {
    setEditingRx(null);
    setRxForm({
      prescriptionId: `RX-${Math.floor(100 + Math.random() * 899)}`,
      patientName: patients[0]?.fullName || '',
      doctorName: doctors[0]?.fullName || '',
      medicationName: '',
      dosage: '',
      frequency: '',
      prescribedDate: getTodayISO(),
      refillsRemaining: 2,
      status: 'Active',
      instructions: '',
    });
    setErrors({});
    setRxFormOpen(true);
  };

  const openEditRx = (rx: PrescriptionRecord) => {
    setEditingRx(rx);
    setRxForm({
      prescriptionId: rx.prescriptionId,
      patientName: rx.patientName,
      doctorName: rx.doctorName,
      medicationName: rx.medicationName,
      dosage: rx.dosage,
      frequency: rx.frequency,
      prescribedDate: rx.prescribedDate,
      refillsRemaining: rx.refillsRemaining,
      status: rx.status,
      instructions: rx.instructions || '',
    });
    setErrors({});
    setRxFormOpen(true);
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    const next: Record<string, string> = {};
    if (!PATTERNS.CODE_ID.test(reportForm.reportId.trim().toUpperCase()) || reportForm.reportId.trim().length < 3) {
      next.reportId = 'Use uppercase letters, digits, or hyphens (min 3 chars).';
    }
    if (reportForm.patientName.trim().length < 2) next.patientName = 'Enter patient full name.';
    if (reportForm.doctorName.trim().length < 2) next.doctorName = 'Enter ordering physician.';
    if (reportForm.title.trim().length < 2) next.title = 'Enter report title.';
    if (!PATTERNS.DATE.test(reportForm.reportDate)) next.reportDate = 'Select a valid date.';
    if (reportForm.summary.trim().length < 2) next.summary = 'Provide a brief clinical summary.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const matchedPatient = patients.find((p) => p.fullName === reportForm.patientName.trim());
      if (editingReport) {
        await updateMedicalReport(firebaseUser.uid, profile.displayName, editingReport.id, {
          doctorName: reportForm.doctorName,
          reportType: reportForm.reportType,
          title: reportForm.title,
          reportDate: reportForm.reportDate,
          summary: reportForm.summary,
          fileName: reportForm.fileName,
          status: reportForm.status,
        });
        pushToast(`Updated ${reportForm.title}`);
      } else {
        await createMedicalReport(firebaseUser.uid, profile.displayName, {
          reportId: reportForm.reportId,
          patientDocId: matchedPatient?.id,
          patientName: reportForm.patientName,
          doctorName: reportForm.doctorName,
          reportType: reportForm.reportType,
          title: reportForm.title,
          reportDate: reportForm.reportDate,
          summary: reportForm.summary,
          fileName: reportForm.fileName,
          status: reportForm.status,
        });
        pushToast(`Added medical report ${reportForm.reportId}`);
      }
      setReportFormOpen(false);
      await refreshData();
    } catch {
      pushToast('Unable to save medical report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    const next: Record<string, string> = {};
    if (!PATTERNS.CODE_ID.test(rxForm.prescriptionId.trim().toUpperCase()) || rxForm.prescriptionId.trim().length < 3) {
      next.prescriptionId = 'Use uppercase letters, digits, or hyphens (min 3 chars).';
    }
    if (rxForm.patientName.trim().length < 2) next.patientName = 'Enter patient full name.';
    if (rxForm.doctorName.trim().length < 2) next.doctorName = 'Enter prescribing physician.';
    if (rxForm.medicationName.trim().length < 2) next.medicationName = 'Enter medication name.';
    if (rxForm.dosage.trim().length < 1) next.dosage = 'Enter dosage.';
    if (rxForm.frequency.trim().length < 2) next.frequency = 'Enter frequency.';
    if (!PATTERNS.DATE.test(rxForm.prescribedDate)) next.prescribedDate = 'Select a valid date.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const matchedPatient = patients.find((p) => p.fullName === rxForm.patientName.trim());
      if (editingRx) {
        await updatePrescription(firebaseUser.uid, profile.displayName, editingRx.id, {
          doctorName: rxForm.doctorName,
          medicationName: rxForm.medicationName,
          dosage: rxForm.dosage,
          frequency: rxForm.frequency,
          prescribedDate: rxForm.prescribedDate,
          refillsRemaining: rxForm.refillsRemaining,
          status: rxForm.status,
          instructions: rxForm.instructions,
        });
        pushToast(`Updated prescription ${rxForm.medicationName}`);
      } else {
        await createPrescription(firebaseUser.uid, profile.displayName, {
          prescriptionId: rxForm.prescriptionId,
          patientDocId: matchedPatient?.id,
          patientName: rxForm.patientName,
          doctorName: rxForm.doctorName,
          medicationName: rxForm.medicationName,
          dosage: rxForm.dosage,
          frequency: rxForm.frequency,
          prescribedDate: rxForm.prescribedDate,
          refillsRemaining: rxForm.refillsRemaining,
          status: rxForm.status,
          instructions: rxForm.instructions,
        });
        pushToast(`Issued prescription ${rxForm.prescriptionId}`);
      }
      setRxFormOpen(false);
      await refreshData();
    } catch {
      pushToast('Unable to save prescription.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const finalizeReport = async (r: MedicalReportRecord) => {
    if (!firebaseUser || !profile) return;
    try {
      await updateMedicalReport(firebaseUser.uid, profile.displayName, r.id, { status: 'Finalized' });
      pushToast(`Marked ${r.reportId} as Finalized`);
      await refreshData();
    } catch {
      pushToast('Unable to finalize report.', 'error');
    }
  };

  const pendingReportsCount = medicalReports.filter((r) => r.status === 'Pending Review').length;
  const activeRxCount = prescriptions.filter((rx) => rx.status === 'Active').length;

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Medical Reports</p>
            <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums mt-1">
              {medicalReports.length}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Reports Pending Review</p>
            <p className="font-mono text-xl font-semibold text-amber-700 tabular-nums mt-1">
              {pendingReportsCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Prescriptions</p>
            <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums mt-1">
              {activeRxCount}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Pill className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Sub-Tabs & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'reports'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Medical Reports
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('prescriptions')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'prescriptions'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Pill className="w-3.5 h-3.5" />
              Prescriptions
            </button>
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'reports'
                  ? 'Search report title, patient, doctor...'
                  : 'Search medication, patient, doctor...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {activeTab === 'reports' ? (
            <select
              value={reportStatusFilter}
              onChange={(e) => setReportStatusFilter(e.target.value as 'All' | MedicalReportStatus)}
              aria-label="Filter reports by status"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="All">All statuses</option>
              <option value="Finalized">Finalized</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Archived">Archived</option>
            </select>
          ) : (
            <select
              value={rxStatusFilter}
              onChange={(e) => setRxStatusFilter(e.target.value as 'All' | PrescriptionStatus)}
              aria-label="Filter prescriptions by status"
              className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Discontinued">Discontinued</option>
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={activeTab === 'reports' ? openCreateReport : openCreateRx}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {activeTab === 'reports' ? 'Add Medical Report' : 'Issue Prescription'}
        </button>
      </div>

      {/* Reports Table */}
      {activeTab === 'reports' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-900">Diagnostic &amp; Clinical Reports</span>
            <span className="font-mono tabular-nums">{filteredReports.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="px-4 py-2.5 whitespace-nowrap">Report ID</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Patient</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Type</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Title</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Physician</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Date</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              {loadingData ? (
                <SkeletonRows rows={5} cols={8} />
              ) : filteredReports.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        title="No medical reports found"
                        description="Add a diagnostic lab panel, imaging study, or discharge summary for an authenticated patient."
                        actionLabel="Add Medical Report"
                        onAction={openCreateReport}
                      />
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredReports.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                        {r.reportId}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {r.patientName}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{r.reportType}</td>
                      <td className="px-4 py-3 text-slate-900 max-w-[240px] truncate">{r.title}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{r.doctorName}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {r.reportDate}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel
                          status={r.status === 'Finalized' ? 'Completed' : r.status}
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingReport(r)}
                            title="View report"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {r.status === 'Pending Review' && (
                            <button
                              type="button"
                              onClick={() => finalizeReport(r)}
                              title="Finalize report"
                              className="px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50 rounded-md"
                            >
                              Finalize
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditReport(r)}
                            title="Edit report"
                            className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingReport(r)}
                            title="Delete report"
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      ) : (
        /* Prescriptions Table */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium text-slate-900">Patient Prescriptions</span>
            <span className="font-mono tabular-nums">{filteredPrescriptions.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                  <th className="px-4 py-2.5 whitespace-nowrap">Rx ID</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Patient</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Medication</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Dosage &amp; Frequency</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Prescriber</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Refills</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-2.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              {loadingData ? (
                <SkeletonRows rows={5} cols={8} />
              ) : filteredPrescriptions.length === 0 ? (
                <tbody>
                  <tr>
                    <td colSpan={8}>
                      <EmptyState
                        title="No prescriptions found"
                        description="Record an active medication prescription for a registered patient."
                        actionLabel="Issue Prescription"
                        onAction={openCreateRx}
                      />
                    </td>
                  </tr>
                </tbody>
              ) : (
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredPrescriptions.map((rx) => (
                    <tr key={rx.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono tabular-nums font-medium text-slate-700 whitespace-nowrap">
                        {rx.prescriptionId}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {rx.patientName}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {rx.medicationName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {rx.dosage} · {rx.frequency}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{rx.doctorName}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                        {rx.refillsRemaining}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel
                          status={
                            rx.status === 'Discontinued'
                              ? 'Cancelled'
                              : rx.status === 'Completed'
                              ? 'Completed'
                              : 'Active'
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditRx(rx)}
                            title="Edit prescription"
                            className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingRx(rx)}
                            title="Delete prescription"
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Report Modal */}
      <Modal
        open={reportFormOpen}
        onClose={() => setReportFormOpen(false)}
        title={editingReport ? 'Edit medical report' : 'Add medical report'}
        subtitle="Protected clinical & diagnostic report entry"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Report ID</label>
              <input
                type="text"
                value={reportForm.reportId}
                disabled={Boolean(editingReport)}
                onChange={(e) => setReportForm({ ...reportForm, reportId: e.target.value.toUpperCase() })}
                className={`${inputClass} font-mono disabled:bg-slate-50`}
              />
              {errors.reportId && <p className="text-[11px] text-red-600 mt-1">{errors.reportId}</p>}
            </div>
            <div>
              <label className={labelClass}>Report Type</label>
              <select
                value={reportForm.reportType}
                onChange={(e) =>
                  setReportForm({ ...reportForm, reportType: e.target.value as MedicalReportType })
                }
                className={inputClass}
              >
                {REPORT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Patient Name</label>
              <input
                type="text"
                list="report-patient-list"
                disabled={Boolean(editingReport)}
                value={reportForm.patientName}
                onChange={(e) => setReportForm({ ...reportForm, patientName: e.target.value })}
                className={`${inputClass} disabled:bg-slate-50`}
                placeholder="Select or enter patient"
              />
              <datalist id="report-patient-list">
                {patients.map((p) => (
                  <option key={p.id} value={p.fullName} />
                ))}
              </datalist>
              {errors.patientName && <p className="text-[11px] text-red-600 mt-1">{errors.patientName}</p>}
            </div>
            <div>
              <label className={labelClass}>Ordering Physician</label>
              <input
                type="text"
                list="report-doctor-list"
                value={reportForm.doctorName}
                onChange={(e) => setReportForm({ ...reportForm, doctorName: e.target.value })}
                className={inputClass}
                placeholder="Dr. Evelyn Reed"
              />
              <datalist id="report-doctor-list">
                {doctors.map((d) => (
                  <option key={d.id} value={d.fullName} />
                ))}
              </datalist>
              {errors.doctorName && <p className="text-[11px] text-red-600 mt-1">{errors.doctorName}</p>}
            </div>
            <div>
              <label className={labelClass}>Report Title</label>
              <input
                type="text"
                value={reportForm.title}
                onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                className={inputClass}
                placeholder="Complete Blood Count & Lipid Panel"
              />
              {errors.title && <p className="text-[11px] text-red-600 mt-1">{errors.title}</p>}
            </div>
            <div>
              <label className={labelClass}>Report Date</label>
              <input
                type="date"
                value={reportForm.reportDate}
                onChange={(e) => setReportForm({ ...reportForm, reportDate: e.target.value })}
                className={inputClass}
              />
              {errors.reportDate && <p className="text-[11px] text-red-600 mt-1">{errors.reportDate}</p>}
            </div>
            <div>
              <label className={labelClass}>Attachment File Name</label>
              <input
                type="text"
                value={reportForm.fileName}
                onChange={(e) => setReportForm({ ...reportForm, fileName: e.target.value })}
                className={inputClass}
                placeholder="lab_panel_report.pdf"
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={reportForm.status}
                onChange={(e) =>
                  setReportForm({ ...reportForm, status: e.target.value as MedicalReportStatus })
                }
                className={inputClass}
              >
                <option value="Pending Review">Pending Review</option>
                <option value="Finalized">Finalized</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Findings / Summary</label>
            <textarea
              rows={3}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              value={reportForm.summary}
              onChange={(e) => setReportForm({ ...reportForm, summary: e.target.value })}
              className={inputClass}
              placeholder="Diagnostic findings and outpatient follow-up summary..."
            />
            {errors.summary && <p className="text-[11px] text-red-600 mt-1">{errors.summary}</p>}
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setReportFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingReport ? 'Save Report' : 'Create Report'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Report Modal */}
      <Modal
        open={Boolean(viewingReport)}
        onClose={() => setViewingReport(null)}
        title={viewingReport?.title || 'Medical Report'}
        subtitle={viewingReport ? `${viewingReport.reportId} · ${viewingReport.reportType}` : undefined}
      >
        {viewingReport && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-slate-500">Patient</p>
                <p className="font-medium text-slate-900 mt-0.5">{viewingReport.patientName}</p>
              </div>
              <div>
                <p className="text-slate-500">Ordering Physician</p>
                <p className="font-medium text-slate-900 mt-0.5">{viewingReport.doctorName}</p>
              </div>
              <div>
                <p className="text-slate-500">Report Date</p>
                <p className="font-mono font-medium text-slate-900 mt-0.5">{viewingReport.reportDate}</p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <div className="mt-0.5">
                  <StatusLabel
                    status={viewingReport.status === 'Finalized' ? 'Completed' : viewingReport.status}
                  />
                </div>
              </div>
            </div>
            <div>
              <p className="text-slate-500 mb-1">Summary &amp; Observations</p>
              <p className="text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-3 leading-relaxed">
                {viewingReport.summary}
              </p>
            </div>
            {viewingReport.fileName && (
              <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="font-mono text-slate-700">{viewingReport.fileName}</span>
                <span className="text-[11px] text-slate-500">Verified attachment reference</span>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create / Edit Prescription Modal */}
      <Modal
        open={rxFormOpen}
        onClose={() => setRxFormOpen(false)}
        title={editingRx ? 'Edit prescription' : 'Issue prescription'}
        subtitle="Medication dosage, frequency, and refill tracking"
      >
        <form onSubmit={handleRxSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Prescription ID</label>
              <input
                type="text"
                value={rxForm.prescriptionId}
                disabled={Boolean(editingRx)}
                onChange={(e) => setRxForm({ ...rxForm, prescriptionId: e.target.value.toUpperCase() })}
                className={`${inputClass} font-mono disabled:bg-slate-50`}
              />
              {errors.prescriptionId && <p className="text-[11px] text-red-600 mt-1">{errors.prescriptionId}</p>}
            </div>
            <div>
              <label className={labelClass}>Prescribed Date</label>
              <input
                type="date"
                value={rxForm.prescribedDate}
                onChange={(e) => setRxForm({ ...rxForm, prescribedDate: e.target.value })}
                className={inputClass}
              />
              {errors.prescribedDate && <p className="text-[11px] text-red-600 mt-1">{errors.prescribedDate}</p>}
            </div>
            <div>
              <label className={labelClass}>Patient Name</label>
              <input
                type="text"
                list="rx-patient-list"
                disabled={Boolean(editingRx)}
                value={rxForm.patientName}
                onChange={(e) => setRxForm({ ...rxForm, patientName: e.target.value })}
                className={`${inputClass} disabled:bg-slate-50`}
              />
              <datalist id="rx-patient-list">
                {patients.map((p) => (
                  <option key={p.id} value={p.fullName} />
                ))}
              </datalist>
              {errors.patientName && <p className="text-[11px] text-red-600 mt-1">{errors.patientName}</p>}
            </div>
            <div>
              <label className={labelClass}>Prescribing Physician</label>
              <input
                type="text"
                list="rx-doctor-list"
                value={rxForm.doctorName}
                onChange={(e) => setRxForm({ ...rxForm, doctorName: e.target.value })}
                className={inputClass}
              />
              <datalist id="rx-doctor-list">
                {doctors.map((d) => (
                  <option key={d.id} value={d.fullName} />
                ))}
              </datalist>
              {errors.doctorName && <p className="text-[11px] text-red-600 mt-1">{errors.doctorName}</p>}
            </div>
            <div>
              <label className={labelClass}>Medication Name</label>
              <input
                type="text"
                value={rxForm.medicationName}
                onChange={(e) => setRxForm({ ...rxForm, medicationName: e.target.value })}
                className={inputClass}
                placeholder="Lisinopril"
              />
              {errors.medicationName && <p className="text-[11px] text-red-600 mt-1">{errors.medicationName}</p>}
            </div>
            <div>
              <label className={labelClass}>Dosage</label>
              <input
                type="text"
                value={rxForm.dosage}
                onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })}
                className={inputClass}
                placeholder="10 mg tablet"
              />
              {errors.dosage && <p className="text-[11px] text-red-600 mt-1">{errors.dosage}</p>}
            </div>
            <div>
              <label className={labelClass}>Frequency</label>
              <input
                type="text"
                value={rxForm.frequency}
                onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })}
                className={inputClass}
                placeholder="Once daily in morning"
              />
              {errors.frequency && <p className="text-[11px] text-red-600 mt-1">{errors.frequency}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Refills</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={rxForm.refillsRemaining}
                  onChange={(e) =>
                    setRxForm({ ...rxForm, refillsRemaining: Number(e.target.value) || 0 })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Status</label>
                <select
                  value={rxForm.status}
                  onChange={(e) => setRxForm({ ...rxForm, status: e.target.value as PrescriptionStatus })}
                  className={inputClass}
                >
                  <option value="Active">Active</option>
                  <option value="Completed">Completed</option>
                  <option value="Discontinued">Discontinued</option>
                </select>
              </div>
            </div>
          </div>
          <div>
            <label className={labelClass}>Pharmacy &amp; Patient Instructions</label>
            <textarea
              rows={2}
              maxLength={400}
              value={rxForm.instructions}
              onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })}
              className={inputClass}
              placeholder="Take with food; avoid grapefruit juice."
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRxFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-60"
            >
              {submitting ? 'Saving...' : editingRx ? 'Save Prescription' : 'Issue Prescription'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingReport)}
        title="Delete medical report?"
        description={`This permanently removes ${deletingReport?.title} (${deletingReport?.reportId}).`}
        confirmLabel="Delete Report"
        danger
        onConfirm={async () => {
          if (!firebaseUser || !profile || !deletingReport) return;
          await deleteMedicalReport(firebaseUser.uid, profile.displayName, deletingReport.id, deletingReport.title);
          pushToast(`Deleted ${deletingReport.reportId}`, 'info');
          setDeletingReport(null);
          await refreshData();
        }}
        onCancel={() => setDeletingReport(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingRx)}
        title="Delete prescription?"
        description={`This removes ${deletingRx?.medicationName} (${deletingRx?.prescriptionId}) from the patient's record.`}
        confirmLabel="Delete Prescription"
        danger
        onConfirm={async () => {
          if (!firebaseUser || !profile || !deletingRx) return;
          await deletePrescription(firebaseUser.uid, profile.displayName, deletingRx.id, deletingRx.medicationName);
          pushToast(`Deleted ${deletingRx.prescriptionId}`, 'info');
          setDeletingRx(null);
          await refreshData();
        }}
        onCancel={() => setDeletingRx(null)}
      />
    </div>
  );
};
