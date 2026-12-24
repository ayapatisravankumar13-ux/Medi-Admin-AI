import axios from 'axios';
import { auth } from '../firebase/config';

/**
 * External Python FastAPI Backend Integration Client
 * -------------------------------------------------
 * Ready to connect directly to your existing FastAPI + PostgreSQL + SQLAlchemy backend
 * without replacing your database.
 *
 * Base URL defaults to http://127.0.0.1:8000 (can be overridden via VITE_FASTAPI_BASE_URL).
 */
export const FASTAPI_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FASTAPI_BASE_URL) ||
  'http://127.0.0.1:8000';

const api = axios.create({
  baseURL: FASTAPI_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Attach verified Firebase ID token as Bearer header and block unauthenticated private API calls
api.interceptors.request.use(
  async (config) => {
    const urlPath = config.url || '';
    const isPublicEndpoint = urlPath === '/health' || urlPath === '/api/health';
    const currentUser = auth?.currentUser;
    if (!isPublicEndpoint && !currentUser) {
      return Promise.reject({
        status: 401,
        message: 'Authentication required to access private patient APIs.',
        isNetworkError: false,
      });
    }
    if (currentUser) {
      const token = await currentUser.getIdToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Normalize API errors into consistent user-facing messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const detail =
      error?.response?.data?.detail ||
      error?.response?.data?.message ||
      error?.message ||
      'Unable to reach FastAPI backend.';
    return Promise.reject({
      status: error?.response?.status ?? 0,
      message: detail,
      isNetworkError: !error?.response,
      raw: error,
    });
  }
);

export const fastApiEndpoints = {
  health: () => api.get('/health'),
  patients: {
    list: (params) => api.get('/api/patients', { params }),
    create: (payload) => api.post('/api/patients', payload),
    update: (id, payload) => api.put(`/api/patients/${id}`, payload),
    remove: (id) => api.delete(`/api/patients/${id}`),
  },
  doctors: {
    list: (params) => api.get('/api/doctors', { params }),
    create: (payload) => api.post('/api/doctors', payload),
    update: (id, payload) => api.put(`/api/doctors/${id}`, payload),
    remove: (id) => api.delete(`/api/doctors/${id}`),
  },
  appointments: {
    list: (params) => api.get('/api/appointments', { params }),
    create: (payload) => api.post('/api/appointments', payload),
    update: (id, payload) => api.put(`/api/appointments/${id}`, payload),
    cancel: (id) => api.patch(`/api/appointments/${id}/cancel`),
  },
  reminders: {
    list: (params) => api.get('/api/reminders', { params }),
    create: (payload) => api.post('/api/reminders', payload),
    approve: (id) => api.post(`/api/reminders/${id}/approve`),
  },
  insurance: {
    list: (params) => api.get('/api/insurance', { params }),
    create: (payload) => api.post('/api/insurance', payload),
    update: (id, payload) => api.put(`/api/insurance/${id}`, payload),
  },
  billing: {
    list: (params) => api.get('/api/billing', { params }),
    create: (payload) => api.post('/api/billing', payload),
    update: (id, payload) => api.put(`/api/billing/${id}`, payload),
  },
  documents: {
    list: (params) => api.get('/api/documents', { params }),
    upload: (formData) =>
      api.post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }),
  },
  ai: {
    chat: (payload) => api.post('/api/ai/assistant', payload),
  },
  analytics: {
    summary: (params) => api.get('/api/reports/summary', { params }),
  },
  logs: {
    list: (params) => api.get('/api/activity-logs', { params }),
  },
};

export default api;
