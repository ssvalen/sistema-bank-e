import type {
  ApplicationStatus,
  DocumentType,
  InstallmentStatus,
  LoanStatus,
  PaymentCondition,
  Role,
} from '../api/types';

export const ROLE_LABEL: Record<Role, string> = {
  OFFICER: 'Oficial de créditos',
  CASHIER: 'Cajero',
  SUPERVISOR: 'Supervisor',
};

export const DOCUMENT_LABEL: Record<DocumentType, string> = { DPI: 'DPI', PASSPORT: 'Pasaporte' };

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  IN_PROCESS: 'En proceso',
  APPROVED: 'Aprobada',
  REJECTED: 'Rechazada',
};

export const LOAN_STATUS_LABEL: Record<LoanStatus, string> = { ACTIVE: 'Activo', PAID_OFF: 'Pagado' };

export const PAYMENT_CONDITION_LABEL: Record<PaymentCondition, string> = {
  CURRENT: 'Al día',
  OVERDUE: 'En atraso',
};

export const INSTALLMENT_STATUS_LABEL: Record<InstallmentStatus, string> = {
  PENDING: 'Pendiente',
  PARTIAL: 'Pago parcial',
  PAID: 'Pagada',
};
