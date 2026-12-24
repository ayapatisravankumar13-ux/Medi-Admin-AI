import type { AxiosInstance, AxiosResponse } from 'axios';

declare module '../api/axios.js' {
  export const FASTAPI_BASE_URL: string;
  export const fastApiEndpoints: {
    health: () => Promise<AxiosResponse>;
    patients: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      create: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
      update: (id: string, payload: Record<string, unknown>) => Promise<AxiosResponse>;
      remove: (id: string) => Promise<AxiosResponse>;
    };
    doctors: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      create: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
      update: (id: string, payload: Record<string, unknown>) => Promise<AxiosResponse>;
      remove: (id: string) => Promise<AxiosResponse>;
    };
    appointments: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      create: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
      update: (id: string, payload: Record<string, unknown>) => Promise<AxiosResponse>;
      cancel: (id: string) => Promise<AxiosResponse>;
    };
    reminders: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      create: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
      approve: (id: string) => Promise<AxiosResponse>;
    };
    insurance: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      create: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
      update: (id: string, payload: Record<string, unknown>) => Promise<AxiosResponse>;
    };
    billing: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      create: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
      update: (id: string, payload: Record<string, unknown>) => Promise<AxiosResponse>;
    };
    documents: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
      upload: (formData: FormData) => Promise<AxiosResponse>;
    };
    ai: {
      chat: (payload: Record<string, unknown>) => Promise<AxiosResponse>;
    };
    analytics: {
      summary: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
    };
    logs: {
      list: (params?: Record<string, unknown>) => Promise<AxiosResponse>;
    };
  };
  const api: AxiosInstance;
  export default api;
}
