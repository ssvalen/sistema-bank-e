import type { Installment, LoanDetail } from '../api/types';

/** La próxima cuota es la primera sin pagar que no ha vencido. Las anteriores sin pagar están vencidas. */
export function isOverdue(installment: Installment, loan: Pick<LoanDetail, 'nextInstallment'>): boolean {
  if (installment.status === 'PAID') return false;
  return !loan.nextInstallment || installment.number < loan.nextInstallment.number;
}
