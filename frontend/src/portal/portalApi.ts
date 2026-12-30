import { queryOptions } from '@tanstack/react-query';
import { send } from '../api/transport';
import type { ClientInput, Product } from '../api/types';

export interface PortalInfo {
  entityName: string;
  contactPhone?: string;
  contactEmail?: string;
  acceptingApplications: boolean;
}

export interface PublicApplicationInput extends ClientInput {
  productId: number;
  requestedAmount: number;
  requestedTerm: number;
  purpose: string;
  monthlyIncome: number;
  occupation: string;
}

export type PublicStatus = 'RECEIVED' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';

/** Peticiones del portal. Van sin token y el código viaja solo en el cuerpo. */
export const portalApi = {
  info: () => send<PortalInfo>('/public/info'),
  products: () => send<Product[]>('/public/products'),
  submit: (body: PublicApplicationInput, key: string) =>
    send<{ trackingCode: string }>('/public/applications', {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': key },
    }),
  status: (trackingCode: string) =>
    send<{ status: PublicStatus }>('/public/applications/status', { method: 'POST', body: { trackingCode } }),
};

// Volver a la ventana no debe cambiar los préstamos mientras se llena el formulario.
export const portalQueries = {
  info: queryOptions({ queryKey: ['info'], queryFn: portalApi.info, refetchOnWindowFocus: false }),
  products: queryOptions({ queryKey: ['products'], queryFn: portalApi.products, refetchOnWindowFocus: false }),
};
