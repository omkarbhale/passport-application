import axios from 'axios';
import type {
  AuthResponse,
  User,
  Application,
  Document,
  Appointment,
  PassportCenter,
  TimeSlot,
} from '@/types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: async (data: { email: string; password: string; name: string }): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  login: async (data: { email: string; password: string }): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', data);
    return response.data;
  },

  getMe: async (): Promise<{ user: User }> => {
    const response = await api.get<{ user: User }>('/auth/me');
    return response.data;
  },

  updateProfile: async (data: Partial<User>): Promise<{ user: User }> => {
    const response = await api.put<{ user: User }>('/auth/profile', data);
    return response.data;
  },
};

export const applicationApi = {
  list: async (): Promise<{ applications: Application[] }> => {
    const response = await api.get<{ applications: Application[] }>('/applications');
    return response.data;
  },

  get: async (id: string): Promise<{ application: Application }> => {
    const response = await api.get<{ application: Application }>(`/applications/${id}`);
    return response.data;
  },

  create: async (data?: { type: string }): Promise<{ application: Application }> => {
    const response = await api.post<{ application: Application }>('/applications', data);
    return response.data;
  },

  update: async (id: string, data: Partial<Application>): Promise<{ application: Application }> => {
    const response = await api.put<{ application: Application }>(`/applications/${id}`, data);
    return response.data;
  },

  submit: async (id: string): Promise<{ application: Application }> => {
    const response = await api.put<{ application: Application }>(`/applications/${id}/submit`);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/applications/${id}`);
  },

  exportPdf: async (id: string): Promise<Blob> => {
    const response = await api.get(`/applications/${id}/export/pdf`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export const documentApi = {
  upload: async (
    applicationId: string,
    file: File,
    type: string
  ): Promise<{ document: Document }> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    const response = await api.post<{ document: Document }>(
      `/documents/upload/${applicationId}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  list: async (applicationId: string): Promise<{ documents: Document[] }> => {
    const response = await api.get<{ documents: Document[] }>(
      `/documents/application/${applicationId}`
    );
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/documents/${id}`);
  },
};

export const appointmentApi = {
  list: async (): Promise<{ appointments: Appointment[] }> => {
    const response = await api.get<{ appointments: Appointment[] }>('/appointments');
    return response.data;
  },

  get: async (id: string): Promise<{ appointment: Appointment }> => {
    const response = await api.get<{ appointment: Appointment }>(`/appointments/${id}`);
    return response.data;
  },

  book: async (data: {
    applicationId: string;
    center: string;
    centerAddress: string;
    date: string;
    timeSlot: string;
  }): Promise<{ appointment: Appointment }> => {
    const response = await api.post<{ appointment: Appointment }>('/appointments', data);
    return response.data;
  },

  cancel: async (id: string): Promise<void> => {
    await api.delete(`/appointments/${id}`);
  },

  getSlots: async (
    centerId: string,
    date: string
  ): Promise<{ slots: TimeSlot[] }> => {
    const response = await api.get<{ slots: TimeSlot[] }>(
      `/appointments/slots/${centerId}?date=${date}`
    );
    return response.data;
  },

  getReceipt: async (id: string): Promise<Blob> => {
    const response = await api.get(`/appointments/${id}/receipt`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export const centerApi = {
  list: async (): Promise<{ centers: PassportCenter[] }> => {
    const response = await api.get<{ centers: PassportCenter[] }>('/centers');
    return response.data;
  },
};
