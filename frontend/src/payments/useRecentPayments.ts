import { useQuery } from '@tanstack/react-query';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { session } from '../auth/session';

const RECENT_MS = 15 * 60_000;

export interface RecentPayments {
  checking: boolean;
  unavailable: boolean;
  matches: Payment[];
}

/** Consulta de nuevo el historial y busca pagos recientes del mismo monto. */
export function useRecentPayments(loanId: number, amount: number): RecentPayments {
  const { data, isError, isFetchedAfterMount } = useQuery({
    ...queries.payments(loanId),
    refetchOnMount: 'always',
    select: (payments) =>
      payments.filter(
        (payment) => payment.amount === amount && session.serverNow() - Date.parse(payment.paidAt) <= RECENT_MS,
      ),
  });
  return { checking: !isFetchedAfterMount, unavailable: isError, matches: data ?? [] };
}
