import type { LoanSummary } from '../api/types';

type Balance = Pick<LoanSummary, 'principal' | 'principalBalance'>;

/** Parte del capital ya pagada, de 0 a 1. Es una proporción para mostrar, no un importe. */
export function paidFraction({ principal, principalBalance }: Balance): number {
  return Math.min(Math.max(1 - principalBalance / principal, 0), 1);
}

/** Se trunca para que solo un préstamo pagado muestre 100.0%. */
export function formatProgress(loan: Balance): string {
  return `${(Math.floor(paidFraction(loan) * 1000 + 1e-9) / 10).toFixed(1)}%`;
}
