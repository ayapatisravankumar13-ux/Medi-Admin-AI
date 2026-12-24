import React, { useState, useMemo } from 'react';
import { Upload, Search, Eye, Download, Trash2, CheckCircle2 } from 'lucide-react';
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
  createDocumentRecord,
  updateDocumentRecord,
  deleteDocumentRecord,
} from '../services/dataService';
import { DocumentCategory, DocumentRecord, DocumentStatus } from '../types/models';

const CATEGORIES: ('All' | DocumentCategory)[] = [
  'All',
  'Patient',
  'Insurance',
  'Billing',
  'Administrative',
];

export const DocumentsPage: React.FC = () => {
  const { documents, firebaseUser, profile, refreshData, pushToast } = useApp();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | DocumentCategory>('All');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewing, setViewing] = useState<DocumentRecord | null>(null);
  const [deleting, setDeleting] = useState<DocumentRecord | null>(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Patient' as DocumentCategory,
    relatedPatientName: '',
    fileName: '',
    mimeType: 'application/pdf',
    sizeLabel: '240 KB',
    status: 'Pending Review' as DocumentStatus,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const matchCat = categoryFilter === 'All' || doc.category === categoryFilter;
      const matchQ =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        (doc.relatedPatientName || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [documents, search, categoryFilter]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setSaving(true);
    try {
      await createDocumentRecord(firebaseUser.uid, profile.displayName, {
        documentId: `DOC-${Math.floor(710 + Math.random() * 289)}`,
        title: form.title.trim(),
        category: form.category,
        relatedPatientName: form.relatedPatientName.trim(),
        fileName: form.fileName.trim() || `${form.title.toLowerCase().replace(/\s+/g, '_')}.pdf`,
        mimeType: form.mimeType,
        sizeLabel: form.sizeLabel,
        status: form.status,
        uploadedBy: profile.displayName,
        notes: form.notes.trim(),
      });
      setUploadOpen(false);
      pushToast('Document registered in repository');
      await refreshData();
    } catch {
      pushToast('Unable to upload document metadata.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadSummary = (docRec: DocumentRecord) => {
    const content = [
      `Medi Admin AI — Document Summary`,
      `Document ID: ${docRec.documentId}`,
      `Title: ${docRec.title}`,
      `Category: ${docRec.category}`,
      `Related Record: ${docRec.relatedPatientName || 'General'}`,
      `Original File: ${docRec.fileName}`,
      `Status: ${docRec.status}`,
      `Uploaded By: ${docRec.uploadedBy}`,
      `Notes: ${docRec.notes || 'None'}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docRec.documentId.toLowerCase()}_metadata.txt`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(`Downloaded ${docRec.documentId} record summary`, 'info');
  };

  const handleVerify = async (docRec: DocumentRecord) => {
    if (!firebaseUser || !profile) return;
    try {
      await updateDocumentRecord(firebaseUser.uid, profile.displayName, docRec.id, {
        status: 'Verified',
      });
      pushToast(`Marked ${docRec.documentId} Verified`);
      await refreshData();
    } catch {
      pushToast('Could not verify document.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!firebaseUser || !profile || !deleting) return;
    try {
      await deleteDocumentRecord(firebaseUser.uid, profile.displayName, deleting.id, deleting.title);
      pushToast('Document removed', 'info');
      setDeleting(null);
      await refreshData();
    } catch {
      pushToast('Failed to remove document.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategoryFilter(c)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  categoryFilter === c
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setForm({
              title: '',
              category: 'Patient',
              relatedPatientName: '',
              fileName: '',
              mimeType: 'application/pdf',
              sizeLabel: '240 KB',
              status: 'Pending Review',
              notes: '',
            });
            setUploadOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          Upload Document
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-900">Healthcare Document Repository</span>
          <span className="font-mono tabular-nums text-slate-500">{filtered.length} files</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Document Title</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Related Record</th>
                <th className="px-4 py-2.5">File</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            {filtered.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      title="No documents found"
                      description="Upload document records organized by patient, insurance, billing, or administrative category."
                    />
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-slate-600 whitespace-nowrap">{d.documentId}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{d.title}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{d.category}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {d.relatedPatientName || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {d.fileName} <span className="font-mono text-[11px]">· {d.sizeLabel}</span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={d.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {d.status !== 'Verified' && (
                          <button
                            type="button"
                            onClick={() => handleVerify(d)}
                            title="Verify document"
                            className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setViewing(d)}
                          title="View details"
                          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSummary(d)}
                          title="Download metadata summary"
                          className="p-1.5 rounded-md text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(d)}
                          title="Delete document"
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

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Register healthcare document"
        subtitle="Categorized metadata stored securely (binary files connect to FastAPI storage)"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>Document Title</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
                placeholder="e.g., Signed Consent Form"
              />
            </div>
            <div>
              <label className={labelClass}>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as DocumentCategory })}
                className={inputClass}
              >
                <option value="Patient">Patient</option>
                <option value="Insurance">Insurance</option>
                <option value="Billing">Billing</option>
                <option value="Administrative">Administrative</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Related Patient / Unit</label>
              <input
                type="text"
                value={form.relatedPatientName}
                onChange={(e) => setForm({ ...form, relatedPatientName: e.target.value })}
                className={inputClass}
                placeholder="Patient name or department"
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Select File</label>
            <label className="flex items-center justify-center gap-2 px-4 py-5 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50 text-xs text-slate-600">
              <Upload className="w-4 h-4 text-slate-400" />
              <span>{form.fileName || 'Choose PDF, PNG, JPG, or DOCX'}</span>
              <input
                type="file"
                className="hidden"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const kb = Math.max(1, Math.round(f.size / 1024));
                    setForm({
                      ...form,
                      fileName: f.name,
                      mimeType: f.type || 'application/octet-stream',
                      sizeLabel: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
                    });
                  }
                }}
              />
            </label>
          </div>

          <div>
            <label className={labelClass}>Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setUploadOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
            >
              {saving ? 'Saving...' : 'Save Document'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing?.title || 'Document Details'}
        subtitle={viewing ? `${viewing.documentId} · ${viewing.category}` : undefined}
      >
        {viewing && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-slate-500">File Name</p>
                <p className="font-mono text-slate-900 mt-0.5 break-all">{viewing.fileName}</p>
              </div>
              <div>
                <p className="text-slate-500">Status</p>
                <div className="mt-0.5">
                  <StatusLabel status={viewing.status} />
                </div>
              </div>
              <div>
                <p className="text-slate-500">Related Record</p>
                <p className="text-slate-900 mt-0.5">{viewing.relatedPatientName || 'General'}</p>
              </div>
              <div>
                <p className="text-slate-500">Uploaded By</p>
                <p className="text-slate-900 mt-0.5">{viewing.uploadedBy}</p>
              </div>
            </div>
            {viewing.notes && <p className="text-slate-600 leading-relaxed">{viewing.notes}</p>}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete document record?"
        description={`Remove "${deleting?.title}" from the document repository?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};
