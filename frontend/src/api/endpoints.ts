import { request } from './http';
import type {
  Applicant,
  Application,
  ApplicationInput,
  Approval,
  Assignment,
  CatalogProduct,
  Client,
  ClientInput,
  ClientPage,
  ClientUpdate,
  DeletionPreview,
  InboxAssignment,
  InboxPage,
  InboxSort,
  LoanDetail,
  LoanSummary,
  Me,
  Payment,
  PaymentPreview,
  PrepaymentPreview,
  Product,
  ProductInput,
  ProductUpdate,
  Reassignment,
  Rejection,
  SettlementQuote,
  StaffMember,
} from './types';

export interface ClientSearch {
  search: string;
  page: number;
  size: number;
}

export interface InboxSearch {
  assignment: InboxAssignment;
  productId?: number;
  sort: InboxSort;
  direction: 'ASC' | 'DESC';
  page: number;
  size: number;
}

export const api = {
  me: () => request<Me>('/me'),
  products: () => request<Product[]>('/products'),
  catalog: () => request<CatalogProduct[]>('/catalog/products'),
  createProduct: (body: ProductInput) => request<CatalogProduct>('/catalog/products', { method: 'POST', body }),
  updateProduct: (id: number, body: ProductUpdate) =>
    request<CatalogProduct>(`/catalog/products/${id}`, { method: 'PUT', body }),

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

  applications: (clientId: number) => request<Application[]>(`/clients/${clientId}/applications`),
  inbox: ({ productId, page, size, ...search }: InboxSearch) => {
    const params = new URLSearchParams({ ...search, page: String(page), size: String(size) });
    if (productId !== undefined) params.set('productId', String(productId));
    return request<InboxPage>(`/applications/inbox?${params}`);
  },
  application: (id: number) => request<Application>(`/applications/${id}`),
  assignments: (id: number) => request<Assignment[]>(`/applications/${id}/assignments`),
  take: (id: number, version: number) =>
    request<Application>(`/applications/${id}/take`, { method: 'POST', body: { version } }),
  reassign: (id: number, body: Reassignment) =>
    request<Application>(`/applications/${id}/reassign`, { method: 'POST', body }),
  staff: () => request<StaffMember[]>('/staff/assignable'),
  createApplication: (clientId: number, body: ApplicationInput) =>
    request<Application>(`/clients/${clientId}/applications`, { method: 'POST', body }),
  /** Sin contenido si la solicitud la registró el personal. */
  applicant: (id: number) => request<Applicant | undefined>(`/applications/${id}/applicant`),
  verify: (id: number, clientId: number, version: number) =>
    request<Application>(`/applications/${id}/verify`, { method: 'POST', body: { clientId, version } }),
  approve: (id: number, body: Approval) =>
    request<Application>(`/applications/${id}/approve`, { method: 'POST', body }),
  reject: (id: number, body: Rejection) =>
    request<Application>(`/applications/${id}/reject`, { method: 'POST', body }),

  clientLoans: (clientId: number) => request<LoanSummary[]>(`/clients/${clientId}/loans`),
  loan: (id: number) => request<LoanDetail>(`/loans/${id}`),
  payments: (loanId: number) => request<Payment[]>(`/loans/${loanId}/payments`),
  previewPayment: (loanId: number, amount: number) =>
    request<PaymentPreview>(`/loans/${loanId}/payments/preview`, { method: 'POST', body: { amount } }),
  registerPayment: (loanId: number, amount: number, key: string) =>
    submit(`/loans/${loanId}/payments`, { amount }, key),
  settlement: (loanId: number) => request<SettlementQuote>(`/loans/${loanId}/settlement`),
  settle: (loanId: number, amount: number, key: string) => submit(`/loans/${loanId}/settlement`, { amount }, key),
  previewPrepayment: (loanId: number, amount: number) =>
    request<PrepaymentPreview>(`/loans/${loanId}/prepayments/preview`, { method: 'POST', body: { amount } }),
  prepay: (loanId: number, amount: number, key: string) => submit(`/loans/${loanId}/prepayments`, { amount }, key),
  reverse: (loanId: number, paymentId: number, reason: string, key: string) =>
    submit(`/loans/${loanId}/payments/${paymentId}/reversal`, { reason }, key),
};

/** Operación con dinero. La clave permite repetirla sin duplicarla. */
function submit(path: string, body: object, key: string): Promise<Payment> {
  return request<Payment>(path, { method: 'POST', body, headers: { 'Idempotency-Key': key } });
}
