import { keepPreviousData, QueryClient, queryOptions } from '@tanstack/react-query';
import { api, type ClientSearch, type InboxSearch } from './endpoints';
import { isOutcomeUnknown } from './errors';

// networkMode 'always' evita que una operación quede en pausa sin conexión y se envíe sola después.
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: 'always',
        retry: (failures, error) => failures < 1 && isOutcomeUnknown(error),
      },
      mutations: { networkMode: 'always', retry: false },
    },
  });
}

export const queries = {
  me: () => queryOptions({ queryKey: ['me'], queryFn: api.me, staleTime: Infinity }),
  products: () => queryOptions({ queryKey: ['products'], queryFn: api.products, staleTime: 5 * 60_000 }),
  catalog: () => queryOptions({ queryKey: ['catalog'], queryFn: api.catalog }),
  clientLists: ['clients', 'list'] as const,
  clients: (search: ClientSearch) =>
    queryOptions({
      queryKey: [...queries.clientLists, search],
      queryFn: () => api.clients(search),
      placeholderData: keepPreviousData,
    }),
  client: (id: number) => queryOptions({ queryKey: ['clients', 'detail', id], queryFn: () => api.client(id) }),
  deletionPreview: (id: number) =>
    queryOptions({
      queryKey: ['clients', 'deletion-preview', id],
      queryFn: () => api.deletionPreview(id),
      gcTime: 0,
    }),
  allClientApplications: ['clients', 'applications'] as const,
  clientApplications: (clientId: number) =>
    queryOptions({
      queryKey: [...queries.allClientApplications, clientId],
      queryFn: () => api.applications(clientId),
    }),
  allApplications: ['applications'] as const,
  inbox: (search: InboxSearch) =>
    queryOptions({
      queryKey: [...queries.allApplications, 'inbox', search],
      queryFn: () => api.inbox(search),
      placeholderData: keepPreviousData,
    }),
  application: (id: number) =>
    queryOptions({ queryKey: [...queries.allApplications, id, 'detail'], queryFn: () => api.application(id) }),
  assignments: (id: number) =>
    queryOptions({ queryKey: [...queries.allApplications, id, 'assignments'], queryFn: () => api.assignments(id) }),
  staff: () => queryOptions({ queryKey: ['staff'], queryFn: api.staff }),
  allClientLoans: ['clients', 'loans'] as const,
  clientLoans: (clientId: number) =>
    queryOptions({ queryKey: [...queries.allClientLoans, clientId], queryFn: () => api.clientLoans(clientId) }),
  loan: (id: number) => queryOptions({ queryKey: ['loans', id, 'detail'], queryFn: () => api.loan(id) }),
  payments: (loanId: number) =>
    queryOptions({ queryKey: ['loans', loanId, 'payments'], queryFn: () => api.payments(loanId) }),
  // Queda fuera de `loans` para que registrar la liquidación no lo vuelva a pedir.
  settlement: (loanId: number) =>
    queryOptions({
      queryKey: ['settlement', loanId],
      queryFn: () => api.settlement(loanId),
      staleTime: Infinity,
      gcTime: 0,
    }),
};
