import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Bot,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  User,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  saveAiMessage,
  updateAiMessageActionStatus,
  createPatient,
  createAppointment,
  createReminder,
  updateInvoice,
  hasAppointmentConflict,
} from '../services/dataService';
import { fastApiEndpoints } from '../api/axios.js';
import { getTodayISO, offsetDateISO } from '../types/models';

const SUGGESTED_PROMPTS = [
  "Show today's appointments",
  'Summarize pending administrative tasks',
  'Check doctor availability',
  'Show pending billing inquiries',
  'Find incomplete insurance documents',
  'Prepare an SMS reminder for Priya Nair tomorrow at 07:30',
  'Register a new patient named Jordan Ellis, phone 555-391-2240, email jordan.ellis@example.org, DOB 1991-03-14',
];

interface LocalProposalPayload {
  type: string;
  title: string;
  summary: string;
  [key: string]: string | undefined;
}

const PAYLOADS_STORAGE_KEY = 'medi_admin_ai_pending_payloads';

function readStoredPayloads(): Record<string, LocalProposalPayload> {
  try {
    const raw = localStorage.getItem(PAYLOADS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalProposalPayload>) : {};
  } catch {
    return {};
  }
}

export const AssistantPage: React.FC = () => {
  const {
    patients,
    doctors,
    appointments,
    reminders,
    insuranceRecords,
    invoices,
    aiMessages,
    settings,
    firebaseUser,
    profile,
    refreshData,
    pushToast,
  } = useApp();

  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingPayloads, setPendingPayloads] =
    useState<Record<string, LocalProposalPayload>>(readStoredPayloads);
  const [executingId, setExecutingId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(PAYLOADS_STORAGE_KEY, JSON.stringify(pendingPayloads));
    } catch {
      // Ignore storage quota issues
    }
  }, [pendingPayloads]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages.length, sending]);

  const buildContextSnapshot = () => {
    const today = getTodayISO();
    const soon = offsetDateISO(30);
    return {
      today,
      counts: {
        patients: patients.length,
        doctors: doctors.length,
        appointmentsToday: appointments.filter((a) => a.date === today).length,
        pendingAppointments: appointments.filter((a) => a.status === 'Pending').length,
        pendingReminders: reminders.filter((r) => r.status === 'Pending' || r.status === 'Failed').length,
        openBillingInquiries: invoices.filter((i) => i.status === 'Inquiry Open' || i.status === 'Overdue').length,
      },
      todaysAppointments: appointments
        .filter((a) => a.date === today)
        .map((a) => ({ id: a.appointmentId, patient: a.patientName, doctor: a.doctorName, time: a.time, status: a.status })),
      doctors: doctors.map((d) => ({ id: d.doctorId, name: d.fullName, specialty: d.specialization, status: d.availabilityStatus })),
      patients: patients.slice(0, 20).map((p) => ({ id: p.patientId, name: p.fullName, phone: p.phone, insurance: p.insuranceStatus })),
      incompleteOrExpiringInsurance: insuranceRecords
        .filter((i) => i.verificationStatus !== 'Verified' || i.expiryDate <= soon)
        .map((i) => ({ patient: i.patientName, provider: i.provider, status: i.verificationStatus, expiry: i.expiryDate, notes: i.notes })),
      billingIssues: invoices
        .filter((inv) => inv.status !== 'Paid')
        .map((inv) => ({ id: inv.invoiceId, patient: inv.patientName, status: inv.status, balanceDue: inv.balanceDue, notes: inv.inquiryNotes })),
      pendingReminders: reminders
        .filter((r) => r.status === 'Pending' || r.status === 'Failed')
        .map((r) => ({ id: r.reminderId, patient: r.patientName, channel: r.channel, status: r.status })),
    };
  };

  const sendMessage = async (textOverride?: string) => {
    const clean = (textOverride ?? prompt).trim();
    if (!clean || !firebaseUser || sending) return;

    setPrompt('');
    setSending(true);
    try {
      await saveAiMessage(firebaseUser.uid, {
        role: 'user',
        content: clean,
        actionStatus: 'none',
      });
      await refreshData();

      const historyPayload = aiMessages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const contextSnapshot = buildContextSnapshot();

      let responseData: {
        reply: string;
        proposedAction?: LocalProposalPayload;
      };

      if (settings?.aiMode === 'fastapi_ai') {
        const res = await fastApiEndpoints.ai.chat({
          prompt: clean,
          contextSnapshot,
          history: historyPayload,
        });
        responseData = res.data;
      } else {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch('/api/ai/assistant', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            prompt: clean,
            contextSnapshot,
            history: historyPayload,
          }),
        });
        const rawText = await res.text();
        let json: { reply?: string; proposedAction?: LocalProposalPayload; error?: string } = {};
        try {
          json = JSON.parse(rawText);
        } catch {
          throw new Error(`AI proxy returned an unexpected response (${res.status}).`);
        }
        if (!res.ok) {
          throw new Error(json?.error || `AI service returned an error (${res.status}).`);
        }
        responseData = {
          reply: json.reply || 'Administrative response prepared.',
          proposedAction: json.proposedAction,
        };
      }

      const proposal = responseData.proposedAction;
      const hasAction = proposal && proposal.type && proposal.type !== 'none';

      const savedId = await saveAiMessage(firebaseUser.uid, {
        role: 'assistant',
        content: responseData.reply || 'Administrative response prepared.',
        actionStatus: hasAction ? 'pending' : 'none',
        actionType: hasAction ? proposal.type : undefined,
        actionTitle: hasAction ? proposal.title : undefined,
        actionSummary: hasAction ? proposal.summary : undefined,
      });

      if (hasAction && savedId && proposal) {
        setPendingPayloads((prev) => ({ ...prev, [savedId]: proposal }));
      }
      await refreshData();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : (err as { message?: string })?.message || 'Unable to reach AI assistant.';
      pushToast(msg, 'error');
      try {
        await saveAiMessage(firebaseUser.uid, {
          role: 'assistant',
          content: `Unable to complete that request right now: ${msg}`,
          actionStatus: 'none',
        });
        await refreshData();
      } catch {
        // Avoid unhandled promise rejections if Firestore write also fails
      }
    } finally {
      setSending(false);
    }
  };

  const handleApproveAction = async (msgId: string, actionType?: string, actionSummary?: string) => {
    if (!firebaseUser || !profile) return;
    setExecutingId(msgId);
    const payload = pendingPayloads[msgId];
    try {
      if (actionType === 'register_patient') {
        const fullName = payload?.fullName || 'New Patient';
        await createPatient(
          firebaseUser.uid,
          profile.displayName,
          {
            patientId: `PAT-${Math.floor(2000 + Math.random() * 7900)}`,
            fullName,
            phone: payload?.phone || '+1 (555) 390-0000',
            email: payload?.email || `${fullName.toLowerCase().replace(/\s+/g, '.')}@example.org`,
            dateOfBirth: /^\d{4}-\d{2}-\d{2}$/.test(payload?.dateOfBirth || '')
              ? payload!.dateOfBirth!
              : '1990-01-01',
            registrationDate: getTodayISO(),
            status: 'Active',
            insuranceStatus: 'Pending',
            notes: payload?.notes || actionSummary || 'Registered via AI-approved intake.',
          },
          'AI Approved'
        );
        pushToast(`Approved & registered ${fullName}`);
      } else if (actionType === 'schedule_appointment') {
        const docMatch =
          doctors.find((d) =>
            d.fullName.toLowerCase().includes((payload?.doctorName || '').toLowerCase())
          ) || doctors.find((d) => d.availabilityStatus !== 'On Leave') || doctors[0];
        const patMatch =
          patients.find((p) =>
            p.fullName.toLowerCase().includes((payload?.patientName || '').toLowerCase())
          ) || patients[0];
        if (!docMatch || !patMatch) {
          throw new Error('Matching patient or doctor not found in workspace.');
        }
        const date = /^\d{4}-\d{2}-\d{2}$/.test(payload?.date || '') ? payload!.date! : offsetDateISO(1);
        const time = /^\d{2}:\d{2}$/.test(payload?.time || '') ? payload!.time! : '10:30';
        const conflict = hasAppointmentConflict(appointments, docMatch.id, date, time, 30);
        if (conflict) {
          throw new Error(`Conflict: ${docMatch.fullName} is already booked at ${time} on ${date}.`);
        }
        await createAppointment(
          firebaseUser.uid,
          profile.displayName,
          {
            appointmentId: `APT-${Math.floor(500 + Math.random() * 499)}`,
            patientDocId: patMatch.id,
            patientName: patMatch.fullName,
            doctorDocId: docMatch.id,
            doctorName: docMatch.fullName,
            specialization: docMatch.specialization,
            date,
            time,
            durationMinutes: 30,
            reason: payload?.reason || 'AI-assisted administrative booking',
            status: 'Scheduled',
          },
          'AI Approved'
        );
        pushToast(`Approved & scheduled ${patMatch.fullName}`);
      } else if (actionType === 'prepare_reminder') {
        const channel =
          payload?.channel === 'Email' || payload?.channel === 'Phone' ? payload.channel : 'SMS';
        await createReminder(
          firebaseUser.uid,
          profile.displayName,
          {
            reminderId: `REM-${Math.floor(500 + Math.random() * 499)}`,
            patientName: payload?.patientName || 'Patient',
            doctorName: payload?.doctorName || '',
            channel,
            scheduledFor: payload?.scheduledFor || `${offsetDateISO(1)} 08:30`,
            message:
              payload?.message ||
              `Reminder: Upcoming appointment scheduled at Meridian General Medical Center.`,
            status: 'Approved',
            approvedBy: profile.displayName,
          },
          'AI Approved'
        );
        pushToast('Approved & queued patient reminder');
      } else if (actionType === 'flag_billing_inquiry') {
        const targetInv = invoices.find(
          (i) =>
            (payload?.invoiceId && i.invoiceId.toLowerCase() === payload.invoiceId.toLowerCase()) ||
            (payload?.patientName && i.patientName.toLowerCase().includes(payload.patientName.toLowerCase()))
        );
        if (!targetInv) throw new Error('Matching invoice was not found.');
        await updateInvoice(
          firebaseUser.uid,
          profile.displayName,
          targetInv.id,
          {
            status: 'Inquiry Open',
            inquiryNotes: payload?.inquiryNotes || actionSummary || 'Flagged for billing review.',
          },
          'AI Approved'
        );
        pushToast(`Flagged inquiry on ${targetInv.invoiceId}`);
      }

      await updateAiMessageActionStatus(msgId, 'approved');
      setPendingPayloads((prev) => {
        const next = { ...prev };
        delete next[msgId];
        return next;
      });
      await refreshData();
    } catch (err: unknown) {
      pushToast(err instanceof Error ? err.message : 'Unable to execute action.', 'error');
    } finally {
      setExecutingId(null);
    }
  };

  const handleDeclineAction = async (msgId: string) => {
    try {
      await updateAiMessageActionStatus(msgId, 'declined');
      setPendingPayloads((prev) => {
        const next = { ...prev };
        delete next[msgId];
        return next;
      });
      pushToast('Proposed action declined', 'info');
      await refreshData();
    } catch {
      pushToast('Failed to update action status.', 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-8.5rem)] min-h-[540px]">
      {/* Chat Panel */}
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Administrative Automation Agent</h2>
              <p className="text-[11px] text-slate-500">
                Mode: {settings?.aiMode === 'fastapi_ai' ? 'FastAPI Endpoint (127.0.0.1:8000)' : 'Server-side AI Assistant'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={refreshData}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            title="Refresh conversation"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {aiMessages.length === 0 && (
            <div className="max-w-lg mx-auto text-center py-8">
              <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mx-auto mb-3">
                <Bot className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                How can I help coordinate administration today?
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Ask to summarize today&apos;s schedule, check doctor availability, find incomplete
                insurance records, review billing inquiries, or draft actions requiring your
                approval.
              </p>
            </div>
          )}

          {aiMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[82%] space-y-2.5 ${
                  msg.role === 'user'
                    ? 'bg-[#2563EB] text-white rounded-xl rounded-tr-sm px-4 py-2.5'
                    : 'bg-[#F4F8FC] border border-slate-200/80 text-slate-800 rounded-xl rounded-tl-sm px-4 py-3'
                }`}
              >
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.content}</p>

                {/* Human-in-the-loop Confirmation Card */}
                {msg.role === 'assistant' && msg.actionStatus !== 'none' && (
                  <div className="mt-2 pt-3 border-t border-slate-200 bg-white rounded-lg p-3 border">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="text-xs font-semibold text-slate-900">
                        {msg.actionTitle || 'Proposed Administrative Action'}
                      </p>
                      <span className="text-[11px] font-medium text-slate-500 capitalize">
                        {msg.actionStatus}
                      </span>
                    </div>
                    {msg.actionSummary && (
                      <p className="text-[11px] text-slate-600 mb-3">{msg.actionSummary}</p>
                    )}

                    {msg.actionStatus === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={executingId === msg.id}
                          onClick={() =>
                            handleApproveAction(msg.id, msg.actionType, msg.actionSummary)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {executingId === msg.id ? 'Executing...' : 'Approve & Execute'}
                        </button>
                        <button
                          type="button"
                          disabled={executingId === msg.id}
                          onClick={() => handleDeclineAction(msg.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-md"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </div>
                    )}
                    {msg.actionStatus === 'approved' && (
                      <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Executed with staff approval and logged.
                      </p>
                    )}
                    {msg.actionStatus === 'declined' && (
                      <p className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" /> Declined — no database changes were made.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="bg-[#F4F8FC] border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
                <span className="text-[11px] text-slate-500 ml-1.5">Reviewing operational records...</span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <div className="p-4 border-t border-slate-200 bg-white space-y-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask about appointments, patients, billing inquiries, insurance, or reminders..."
              className="flex-1 px-3.5 py-2.5 text-xs bg-[#F4F8FC] border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={sending || !prompt.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              Administrative use only. Never performs medical diagnosis, prescribes medication, or
              modifies records without explicit human approval.
            </span>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Suggested Prompts & Governance */}
      <div className="lg:col-span-4 space-y-4 overflow-y-auto">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Suggested Prompts</h3>
          <div className="space-y-2">
            {SUGGESTED_PROMPTS.map((sp) => (
              <button
                key={sp}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(sp)}
                className="w-full text-left px-3 py-2 text-xs text-slate-700 bg-[#F4F8FC] hover:bg-blue-50 hover:text-[#1E3A8A] border border-slate-200/80 rounded-lg transition-colors"
              >
                {sp}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs text-slate-600">
          <h3 className="text-sm font-semibold text-slate-900">Safety & Approval Controls</h3>
          <p className="leading-relaxed">
            Every request passes only a compact authorized snapshot—never raw database credentials.
          </p>
          <p className="leading-relaxed">
            Write proposals remain paused until an authorized staff member clicks{' '}
            <strong className="text-slate-800">Approve &amp; Execute</strong>. Approved actions are
            written permanently to the Activity Log.
          </p>
        </div>
      </div>
    </div>
  );
};
