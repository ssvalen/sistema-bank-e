import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../api/endpoints';
import { ApiError, errorMessage, hasCode, isOutcomeUnknown } from '../api/errors';
import { queries } from '../api/queries';
import type { Payment, SettlementQuote } from '../api/types';
import { session } from '../auth/session';
import { useAttemptStore, usePaymentAttempts } from './attempts';
import type { Operation, PaymentAttempt } from './attemptStore';

// El servidor responde así cuando ya buscó la clave y la operación no existe.
const DEFINITIVE_STATUS = [400, 404, 422];
const DEFINITIVE_CODES = [
  'IDEMPOTENCY_KEY_REUSED',
  'SETTLEMENT_AMOUNT_CHANGED',
  'PAYMENT_ALREADY_REVERSED',
  'NOT_LAST_PAYMENT',
];

export function isDefinitiveRejection(error: unknown): boolean {
  // VERSION_CONFLICT es un bloqueo entre operaciones y no aclara si un envío anterior quedó registrado.
  return (
    hasCode(error, ...DEFINITIVE_CODES) || (error instanceof ApiError && DEFINITIVE_STATUS.includes(error.status))
  );
}

type Draft = Omit<PaymentAttempt, 'loanId' | 'key' | 'sub' | 'sentAt' | 'unresolved' | 'sending'>;

const isSameOperation = (a: Draft, b: Draft) =>
  a.operation === b.operation && a.amount === b.amount && a.paymentId === b.paymentId && a.reason === b.reason;

/** Cobros y reversos de un préstamo. Solo hay un intento a la vez por persona y préstamo. */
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

  // Los mismos datos conservan la clave. Otros datos son otra operación.
  function prepare(draft: Draft) {
    const key = attempt && isSameOperation(attempt, draft) ? attempt.key : crypto.randomUUID();
    store.put({ ...draft, loanId, key, sub, sentAt: Date.now(), unresolved: false });
  }

  // Un intento sin respuesta no se reemplaza por otro porque se perdería su clave.
  function exclusivelyNew<T>(operation: () => Promise<T>): Promise<T | undefined> {
    return attempt?.unresolved ? Promise.resolve(undefined) : exclusively(operation);
  }

  return {
    attempt,
    pending,
    refresh,

    preview: (amount: number) =>
      exclusivelyNew(async () => {
        const preview = await api.previewPayment(loanId, amount);
        prepare({ amount, preview });
        return preview;
      }),

    previewPrepayment: (amount: number) =>
      exclusivelyNew(async () => {
        const prepayment = await api.previewPrepayment(loanId, amount);
        prepare({ operation: 'PREPAYMENT', amount, prepayment });
        return prepayment;
      }),

    prepareSettlement(quote: SettlementQuote) {
      if (!attempt?.unresolved) prepare({ operation: 'SETTLEMENT', amount: quote.amount, quote });
    },

    prepareReversal({ id, amount }: Payment, reason: string) {
      if (!attempt?.unresolved) prepare({ operation: 'REVERSAL', amount, paymentId: id, reason });
    },

    /** Después de una recarga el motivo de un reverso ya no está y hay que darlo de nuevo. */
    confirm: (reason?: string): Promise<Payment | undefined> =>
      exclusively(async () => {
        if (!attempt) return undefined;
        // Se guarda antes de enviar porque la página podría recargarse sin recibir la respuesta.
        const sent: PaymentAttempt = {
          ...attempt,
          reason: reason ?? attempt.reason,
          sentAt: attempt.unresolved ? attempt.sentAt : Date.now(),
          unresolved: true,
        };
        store.put({ ...sent, sending: true });
        try {
          const payment = await send(sent);
          // Si la sesión venció no se vio el recibo y el intento queda para recuperarlo al volver.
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

function send({ operation, loanId, amount, key, paymentId, reason }: PaymentAttempt): Promise<Payment> {
  switch (operation) {
    case 'SETTLEMENT':
      return api.settle(loanId, amount, key);
    case 'PREPAYMENT':
      return api.prepay(loanId, amount, key);
    case 'REVERSAL':
      return api.reverse(loanId, paymentId!, reason!, key);
    default:
      return api.registerPayment(loanId, amount, key);
  }
}

export function paymentErrorMessage(error: unknown, operation: Operation = 'PAYMENT'): string {
  if (hasCode(error, 'VERSION_CONFLICT')) {
    return `El préstamo estaba en uso por otra operación. ${
      operation === 'PAYMENT' ? 'Reintente el pago' : 'Reintente'
    } en unos segundos.`;
  }
  if (operation !== 'PAYMENT' && hasCode(error, 'IDEMPOTENCY_KEY_REUSED')) {
    return 'Este intento no coincide con uno anterior. Revise el historial de pagos antes de repetir la operación.';
  }
  return errorMessage(error);
}
