import { apiClient } from './client';
import type {
  AdminEvent,
  AdminOrganization,
  AdminOverview,
  AuthResponse,
  DashboardSummary,
  EventItem,
  EventLandingPage,
  EventStatus,
  FormField,
  OrganizationProfile,
  PagedResult,
  PublicEventDetail,
  Registration,
  RegistrationStatus,
  ReportsOverview,
  TicketCategory,
  UserSummary,
} from '../types';

export const authApi = {
  register: (formData: FormData) =>
    apiClient.post<AuthResponse>('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload),
  forgotPassword: (email: string) =>
    apiClient.post<{ message: string; devResetToken?: string }>('/auth/forgot-password', { email }),
  resetPassword: (payload: { email: string; token: string; newPassword: string }) =>
    apiClient.post('/auth/reset-password', payload),
  me: () => apiClient.get<UserSummary>('/auth/me'),
};

export const organizationApi = {
  getProfile: () => apiClient.get<OrganizationProfile>('/organization/profile'),
  updateProfile: (payload: {
    name: string;
    email: string;
    phone: string;
    description?: string;
    website?: string;
  }) => apiClient.put<OrganizationProfile>('/organization/profile', payload),
  uploadLogo: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<OrganizationProfile>('/organization/logo', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const dashboardApi = {
  getSummary: () => apiClient.get<DashboardSummary>('/dashboard/summary'),
};

export const eventsApi = {
  getAll: (params?: { search?: string; status?: EventStatus | ''; category?: string }) =>
    apiClient.get<EventItem[]>('/events', { params }),
  getById: (id: string) => apiClient.get<EventItem>(`/events/${id}`),
  create: (payload: any) => apiClient.post<EventItem>('/events', payload),
  update: (id: string, payload: any) => apiClient.put<EventItem>(`/events/${id}`, payload),
  delete: (id: string) => apiClient.delete(`/events/${id}`),
  updateStatus: (id: string, payload: { status?: EventStatus; isRegistrationOpen?: boolean }) =>
    apiClient.patch<EventItem>(`/events/${id}/status`, payload),
  uploadMedia: (id: string, mediaType: 'banner' | 'logo' | 'gallery', file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string }>(`/events/${id}/media?mediaType=${mediaType}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const landingPageApi = {
  get: (eventId: string) => apiClient.get<EventLandingPage>(`/events/${eventId}/landing-page`),
  update: (eventId: string, payload: Omit<EventLandingPage, 'eventId' | 'updatedAt'>) =>
    apiClient.put<EventLandingPage>(`/events/${eventId}/landing-page`, payload),
  preview: (eventId: string) => apiClient.get<PublicEventDetail>(`/events/${eventId}/landing-page/preview`),
};

export const formBuilderApi = {
  get: (eventId: string) => apiClient.get<FormField[]>(`/events/${eventId}/form-fields`),
  save: (eventId: string, fields: FormField[]) =>
    apiClient.put<FormField[]>(`/events/${eventId}/form-fields`, { fields }),
};

export const ticketsApi = {
  getAll: (eventId: string) => apiClient.get<TicketCategory[]>(`/events/${eventId}/tickets`),
  create: (eventId: string, payload: any) => apiClient.post<TicketCategory>(`/events/${eventId}/tickets`, payload),
  update: (eventId: string, ticketId: string, payload: any) =>
    apiClient.put<TicketCategory>(`/events/${eventId}/tickets/${ticketId}`, payload),
  delete: (eventId: string, ticketId: string) =>
    apiClient.delete(`/events/${eventId}/tickets/${ticketId}`),
};

export const publicEventsApi = {
  getBySlug: (slug: string) => apiClient.get<PublicEventDetail>(`/public/events/${slug}`),
  register: (slug: string, payload: any) =>
    apiClient.post<Registration>(`/public/events/${slug}/register`, payload),
  getConfirmation: (slug: string, referenceNumber: string) =>
    apiClient.get<Registration>(`/public/events/${slug}/confirmation/${referenceNumber}`),
};

export const registrationsApi = {
  getAll: (params?: {
    eventId?: string;
    ticketCategoryId?: string;
    status?: RegistrationStatus | '';
    search?: string;
    fromDate?: string;
    toDate?: string;
    page?: number;
    pageSize?: number;
  }) => apiClient.get<PagedResult<Registration>>('/registrations', { params }),
  getById: (id: string) => apiClient.get<Registration>(`/registrations/${id}`),
  updateStatus: (id: string, status: RegistrationStatus) =>
    apiClient.patch<Registration>(`/registrations/${id}/status`, { status }),
  cancel: (id: string) => apiClient.post<Registration>(`/registrations/${id}/cancel`),
  exportCsv: (params?: {
    eventId?: string;
    ticketCategoryId?: string;
    status?: RegistrationStatus | '';
    search?: string;
  }) =>
    apiClient.get('/registrations/export', {
      params,
      responseType: 'blob',
    }),
};

export const reportsApi = {
  getOverview: (eventId?: string) =>
    apiClient.get<ReportsOverview>('/reports/overview', { params: eventId ? { eventId } : undefined }),
};

export const adminApi = {
  getOverview: () => apiClient.get<AdminOverview>('/admin/overview'),
  getOrganizations: () => apiClient.get<AdminOrganization[]>('/admin/organizations'),
  toggleOrganizationActive: (id: string) =>
    apiClient.patch<AdminOrganization>(`/admin/organizations/${id}/toggle-active`),
  getEvents: () => apiClient.get<AdminEvent[]>('/admin/events'),
  takedownEvent: (id: string) => apiClient.patch<AdminEvent>(`/admin/events/${id}/takedown`),
};
