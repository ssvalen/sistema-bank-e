import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../api/endpoints';
import { ApiError, errorMessage, hasCode, isOutcomeUnknown } from '../api/errors';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { session } from '../auth/session';
import { useAttemptStore, usePaymentAttempts } from './attempts';

// El servidor responde así después de buscar la clave: el pago no existe.
const DEFINITIVE_REJECTIONS = [400, 404, 422];

export function isDefinitiveRejection(error: unknown): boolean {
  // VERSION_CONFLICT es un bloqueo entre operaciones: no aclara si un envío anterior quedó registrado.
  return (
    hasCode(error, 'IDEMPOTENCY_KEY_REUSED') ||
    (error instanceof ApiError && DEFINITIVE_REJECTIONS.includes(error.status))
  );
}

export function usePayment(loanId: number) {
  const queryClient = useQueryClient();
  const store = useAttemptStore();
  const sub = session.subject();
  const attempt = usePaymentAttempts().find((item) => item.loanId === loanId && item.sub === sub);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['loans', loanId] });
    void queryClient.invalidateQueries({ queryKey: queries.allClientLoans });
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
        const preview = await api.previewPayment(loanId, amount);
        const key = attempt?.amount === amount ? attempt.key : crypto.randomUUID();
        store.put({ loanId, amount, key, sub, sentAt: Date.now(), preview, unresolved: false });
        return preview;
      }),

    confirm: (): Promise<Payment | undefined> =>
      exclusively(async () => {
        if (!attempt) return undefined;
        // Se guarda antes de enviar: la página podría recargarse sin recibir la respuesta.
        const sent = { ...attempt, sentAt: attempt.unresolved ? attempt.sentAt : Date.now(), unresolved: true };
        store.put({ ...sent, sending: true });
        try {
          const payment = await api.registerPayment(loanId, attempt.amount, attempt.key);
          // Si la sesión venció no se vio el recibo: el intento queda para recuperarlo al volver.
          if (session.hasEnded()) store.put(sent);
          else store.remove(sent);
          return payment;
        } catch (error) {
          if (isDefinitiveRejection(error)) store.remove(sent);
          else store.put({ ...sent, unresolved: attempt.unresolved || isOutcomeUnknown(error) });
          throw error;
        } finally {
          refresh();
        }
      }),

    discard() {
      if (attempt) store.remove(attempt);
      refresh();
    },
  };
}

export function paymentErrorMessage(error: unknown): string {
  return hasCode(error, 'VERSION_CONFLICT')
    ? 'El préstamo estaba en uso por otra operación. Reintente el pago en unos segundos.'
    : errorMessage(error);
}
