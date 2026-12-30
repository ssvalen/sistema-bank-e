import { useQuery } from '@tanstack/react-query';
import { queries } from '../api/queries';
import type { Payment, PaymentKind } from '../api/types';
import { session } from '../auth/session';

const RECENT_MS = 15 * 60_000;

export interface RecentPayments {
  checking: boolean;
  unavailable: boolean;
  matches: Payment[];
}

/** Consulta de nuevo el historial y busca operaciones recientes del mismo tipo y monto, sin contar las revertidas. */
export function useRecentPayments(loanId: number, amount: number, kind: PaymentKind = 'REGULAR'): RecentPayments {
  const { data, isError, isFetchedAfterMount } = useQuery({
    ...queries.payments(loanId),
    refetchOnMount: 'always',
    select: (payments) =>
      payments.filter(
        (payment) =>
          payment.kind === kind &&
          !payment.reversal &&
          payment.amount === amount &&
          session.serverNow() - Date.parse(payment.paidAt) <= RECENT_MS,
      ),
  });
  return { checking: !isFetchedAfterMount, unavailable: isError, matches: data ?? [] };
}
