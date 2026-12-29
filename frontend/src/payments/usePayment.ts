import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../api/endpoints';
import { ApiError, hasCode, isOutcomeUnknown } from '../api/errors';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { session } from '../auth/session';
import { usePaymentAttempts } from './attempts';

interface LoanRef {
  id: number;
  clientId: number;
}

// El servidor responde así después de buscar la clave: el pago no existe.
const DEFINITIVE_REJECTIONS = [400, 404, 422];

export function isDefinitiveRejection(error: unknown): boolean {
  // VERSION_CONFLICT es un bloqueo entre operaciones: no aclara si un envío anterior quedó registrado.
  return (
    hasCode(error, 'IDEMPOTENCY_KEY_REUSED') ||
    (error instanceof ApiError && DEFINITIVE_REJECTIONS.includes(error.status))
  );
}

export function usePayment(loan: LoanRef) {
  const queryClient = useQueryClient();
  const { byLoan, set } = usePaymentAttempts();
  const attempt = byLoan[loan.id];
  const busy = useRef(false);
  const [pending, setPending] = useState(false);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['loans', loan.id] });
    void queryClient.invalidateQueries({ queryKey: queries.clientLoans(loan.clientId).queryKey });
  }

  // La referencia bloquea un segundo clic antes de que React deshabilite el botón.
  async function exclusively<T>(operation: () => Promise<T>): Promise<T | undefined> {
    if (busy.current) return undefined;
    busy.current = true;
    setPending(true);
    try {
      return await operation();
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return {
    attempt,
    pending,

    preview: (amount: number) =>
      exclusively(async () => {
        const preview = await api.previewPayment(loan.id, amount);
        const key = attempt?.amount === amount ? attempt.key : crypto.randomUUID();
        set(loan.id, { amount, key, preview, unresolved: false });
        return preview;
      }),

    confirm: (): Promise<Payment | undefined> =>
      exclusively(async () => {
        if (!attempt) return undefined;
        set(loan.id, { ...attempt, unresolved: true });
        try {
          const payment = await api.registerPayment(loan.id, attempt.amount, attempt.key);
          // Sin sesión no hay recibo en pantalla: se conserva el aviso de revisar el historial.
          if (!session.hasEnded()) set(loan.id, null);
          return payment;
        } catch (error) {
          if (isDefinitiveRejection(error)) set(loan.id, null);
          else set(loan.id, { ...attempt, unresolved: attempt.unresolved || isOutcomeUnknown(error) });
          throw error;
        } finally {
          refresh();
        }
      }),

    discard() {
      set(loan.id, null);
      refresh();
    },
  };
}
