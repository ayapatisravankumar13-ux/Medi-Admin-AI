import React, { useState, useEffect } from 'react';
import { Server, Database, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  AvatarWithFallback,
  StatusLabel,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import {
  updateUserProfileDetails,
  updateWorkspaceSettings,
} from '../services/dataService';
import { fastApiEndpoints, FASTAPI_BASE_URL } from '../api/axios.js';
import { AiMode } from '../types/models';

export const SettingsPage: React.FC = () => {
  const {
    profile,
    settings,
    activityLogs,
    refreshData,
    loadDemoData,
    pushToast,
  } = useApp();

  const actorId = profile?.uid || 'LOCAL_ADMIN';

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [department, setDepartment] = useState(profile?.department || '');
  const [facilityName, setFacilityName] = useState(
    settings?.facilityName || 'Meridian General Medical Center'
  );
  const [aiMode, setAiMode] = useState<AiMode>(settings?.aiMode || 'gemini_proxy');
  const [logQuery, setLogQuery] = useState('');
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setDepartment(profile.department || '');
    }
  }, [profile]);

  useEffect(() => {
    if (settings) {
      setFacilityName(settings.facilityName || 'Meridian General Medical Center');
      setAiMode(settings.aiMode || 'gemini_proxy');
    }
  }, [settings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      pushToast('Display name cannot be empty.', 'error');
      return;
    }
    if (!facilityName.trim()) {
      pushToast('Facility name cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateUserProfileDetails(actorId, {
        displayName: displayName.trim(),
        department: department.trim(),
      });
      await updateWorkspaceSettings(actorId, {
        facilityName: facilityName.trim(),
        aiMode,
      });
      await refreshData();
      pushToast('Profile and workspace settings saved');
    } catch {
      pushToast('Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestFastApi = async () => {
    setPingResult('Checking FastAPI backend...');
    try {
      await fastApiEndpoints.health();
      setPingResult(`Connected to FastAPI backend at ${FASTAPI_BASE_URL}`);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'Backend unreachable';
      setPingResult(
        `Offline (${FASTAPI_BASE_URL}): ${msg}. This is expected unless your local FastAPI server is running.`
      );
    }
  };

  const filteredLogs = activityLogs.filter((l) => {
    const q = logQuery.trim().toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.details.toLowerCase().includes(q) ||
      l.actorName.toLowerCase().includes(q) ||
      l.source.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Admin Profile & Integration Settings */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <AvatarWithFallback
              src={profile?.photoURL}
              name={profile?.displayName || 'Admin'}
              sizeClass="w-14 h-14 text-base"
            />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{profile?.displayName}</h2>
              <p className="text-xs text-slate-500">{profile?.email}</p>
              <p className="text-[11px] text-[#2563EB] font-medium capitalize mt-0.5">
                Role: {profile?.role}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>Facility Name</label>
              <input
                type="text"
                value={facilityName}
                onChange={(e) => setFacilityName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>AI Assistant Mode</label>
              <select
                value={aiMode}
                onChange={(e) => setAiMode(e.target.value as AiMode)}
                className={inputClass}
              >
                <option value="gemini_proxy">Built-in Server Gemini Proxy (Recommended)</option>
                <option value="fastapi_ai">External FastAPI AI Endpoint (127.0.0.1:8000)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>

        {/* FastAPI Integration Readiness Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-slate-900">FastAPI Backend Client</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The Axios client module (<span className="font-mono">src/api/axios.js</span>) is
              configured to connect to your optional external Python FastAPI endpoint when local
              mode is selected.
            </p>
            <div className="px-3 py-2 bg-[#F4F8FC] border border-slate-200 rounded-lg font-mono text-xs text-slate-800">
              {FASTAPI_BASE_URL}
            </div>
            <button
              type="button"
              onClick={handleTestFastApi}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Test /health Connection
            </button>
            {pingResult && <p className="text-[11px] text-slate-600">{pingResult}</p>}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-slate-900">Sample Hospital Dataset</h2>
            </div>
            <p className="text-xs text-slate-600">
              Restore the default browser-local hospital records if you want to reset charts,
              appointments, billing, and schedules.
            </p>
            <button
              type="button"
              onClick={loadDemoData}
              className="px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg"
            >
              Restore Sample Dataset
            </button>
          </div>
        </div>
      </div>



      {/* Activity Logs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Activity Audit Logs</h2>
            <p className="text-xs text-slate-500">Append-only trail of manual and AI-approved actions</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={logQuery}
              onChange={(e) => setLogQuery(e.target.value)}
              placeholder="Filter logs..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F4F8FC] border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#2563EB]"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 text-[11px] font-medium text-slate-500">
                <th className="px-5 py-2.5">Actor</th>
                <th className="px-5 py-2.5">Action</th>
                <th className="px-5 py-2.5">Entity</th>
                <th className="px-5 py-2.5">Source</th>
                <th className="px-5 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No activity logs match your query.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap">{l.actorName}</td>
                    <td className="px-5 py-3 text-slate-800 whitespace-nowrap">{l.action}</td>
                    <td className="px-5 py-3 font-mono text-slate-600 whitespace-nowrap">
                      {l.entityType}
                    </td>
                    <td className="px-5 py-3">
                      <StatusLabel status={l.source} />
                    </td>
                    <td className="px-5 py-3 text-slate-600 max-w-md truncate">{l.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
