import type { Allocation } from '../api/types';
import type { PaymentAttempt } from './attemptStore';

export function paymentSubtitle(loanId: number, clientName?: string): string {
  return clientName ? `Préstamo ${loanId}, ${clientName}` : `Préstamo ${loanId}`;
}

/** Cuotas que cubre un pago por confirmar. Sin respuesta del servidor no se sabe si ya se aplicó y no se señalan. */
export function coveredInstallments(attempt: PaymentAttempt | undefined): Allocation[] | undefined {
  if (!attempt || (attempt.unresolved && !attempt.sending)) return undefined;
  return attempt.preview?.allocations;
}
