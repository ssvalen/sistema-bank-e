import { request } from './http';
import type {
  Application,
  ApplicationInput,
  ApplicationStatus,
  Approval,
  Client,
  ClientInput,
  ClientPage,
  ClientUpdate,
  DeletionPreview,
  LoanDetail,
  LoanSummary,
  Me,
  Payment,
  PaymentPreview,
  Product,
  Rejection,
} from './types';

export interface ClientSearch {
  search: string;
  page: number;
  size: number;
}

export const api = {
  me: () => request<Me>('/me'),
  products: () => request<Product[]>('/products'),

  clients: ({ search, page, size }: ClientSearch) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (search) params.set('search', search);
    return request<ClientPage>(`/clients?${params}`);
  },
  client: (id: number) => request<Client>(`/clients/${id}`),
  createClient: (body: ClientInput) => request<Client>('/clients', { method: 'POST', body }),
  updateClient: (id: number, body: ClientUpdate) => request<Client>(`/clients/${id}`, { method: 'PUT', body }),
  deleteClient: (id: number) => request<void>(`/clients/${id}`, { method: 'DELETE' }),
  deletionPreview: (id: number) => request<DeletionPreview>(`/clients/${id}/deletion-preview`),

  applications: (clientId: number, status?: ApplicationStatus) =>
    request<Application[]>(`/clients/${clientId}/applications${status ? `?status=${status}` : ''}`),
  createApplication: (clientId: number, body: ApplicationInput) =>
    request<Application>(`/clients/${clientId}/applications`, { method: 'POST', body }),
  approve: (id: number, body: Approval) =>
    request<Application>(`/applications/${id}/approve`, { method: 'POST', body }),
  reject: (id: number, body: Rejection) =>
    request<Application>(`/applications/${id}/reject`, { method: 'POST', body }),

  clientLoans: (clientId: number) => request<LoanSummary[]>(`/clients/${clientId}/loans`),
  loan: (id: number) => request<LoanDetail>(`/loans/${id}`),
  payments: (loanId: number) => request<Payment[]>(`/loans/${loanId}/payments`),
  previewPayment: (loanId: number, amount: number) =>
    request<PaymentPreview>(`/loans/${loanId}/payments/preview`, { method: 'POST', body: { amount } }),
  registerPayment: (loanId: number, amount: number, idempotencyKey: string) =>
    request<Payment>(`/loans/${loanId}/payments`, {
      method: 'POST',
      body: { amount },
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
};
