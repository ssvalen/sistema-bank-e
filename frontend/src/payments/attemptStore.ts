import type { PaymentPreview, PrepaymentPreview, SettlementQuote } from '../api/types';
import { toAmountText } from '../shared/amount';
import { tabStorage } from '../shared/tabStorage';

const KEY = 'pagos-sin-confirmar';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const SUBJECT = /^[\w-]{1,64}$/;
const OPERATIONS = ['SETTLEMENT', 'PREPAYMENT', 'REVERSAL'];
const MAX_AMOUNT = 9_999_999_999_999.99;

export type Operation = 'PAYMENT' | 'SETTLEMENT' | 'PREPAYMENT' | 'REVERSAL';

export interface PaymentAttempt {
  /** Sin valor es un pago normal. */
  operation?: Exclude<Operation, 'PAYMENT'>;
  loanId: number;
  amount: number;
  /** Recibo que se revierte. */
  paymentId?: number;
  /** Se conserva al reintentar con los mismos datos. */
  key: string;
  /** Identificador de quien lo envió. Solo esa persona puede reintentar. */
  sub: string;
  sentAt: number;
  /** Se envió y no se sabe si quedó registrado. */
  unresolved: boolean;
  /** Hay una petición en curso en esta página. */
  sending?: boolean;
  /** No se guarda, por eso falta después de recargar. */
  preview?: PaymentPreview;
  prepayment?: PrepaymentPreview;
  quote?: SettlementQuote;
  /** Motivo del reverso. Es texto libre y podría nombrar al cliente, por eso tampoco se guarda. */
  reason?: string;
}

export type AttemptStore = ReturnType<typeof createAttemptStore>;

/** Intentos de cobro y de reverso. Los que no tienen respuesta se copian a sessionStorage para sobrevivir a una recarga. */
export function createAttemptStore() {
  let attempts: readonly PaymentAttempt[] = load();
  let saved = save();
  let leaving = false;
  const listeners = new Set<() => void>();

  function save(): boolean {
    const unresolved = attempts.filter((attempt) => attempt.unresolved);
    if (unresolved.length === 0) {
      tabStorage.remove(KEY);
      return true;
    }
    return tabStorage.write(
      KEY,
      JSON.stringify(
        // Lo que no tiene valor no se escribe.
        unresolved.map(({ operation, loanId, amount, paymentId, key, sentAt, sub }) => ({
          operation,
          loanId,
          amount,
          paymentId,
          key,
          sentAt,
          sub,
        })),
      ),
    );
  }

  function update(next: readonly PaymentAttempt[]): void {
    attempts = next;
    saved = save();
    listeners.forEach((listener) => listener());
  }

  const others = ({ loanId, sub }: PaymentAttempt) =>
    attempts.filter((attempt) => attempt.loanId !== loanId || attempt.sub !== sub);

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot: () => attempts,
    /** Indica si los pagos sin confirmar sobreviven a una recarga. */
    isSaved: () => saved,
    put: (attempt: PaymentAttempt) => update([...others(attempt), attempt]),
    remove: (attempt: PaymentAttempt) => update(others(attempt)),
    /** La salida es para volver a iniciar sesión. Con el intento guardado no hace falta advertir. */
    leaveForLogin() {
      leaving = true;
    },
    /** La salida no ocurrió o se volvió atrás. */
    stay() {
      leaving = false;
    },
    losesPaymentOnExit: () => attempts.some((attempt) => attempt.unresolved) && !(leaving && saved),
  };
}

function load(): PaymentAttempt[] {
  try {
    const stored: unknown = JSON.parse(tabStorage.read(KEY) ?? '[]');
    return Array.isArray(stored) ? stored.flatMap(parse) : [];
  } catch {
    return [];
  }
}

const isId = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) > 0;

// El contenido pudo alterarse desde el navegador, por eso se descarta lo que no tiene el formato exacto.
function parse(value: unknown): PaymentAttempt[] {
  if (typeof value !== 'object' || value === null) return [];
  const { operation, loanId, amount, paymentId, key, sentAt, sub } = value as Record<string, unknown>;
  const valid =
    (operation === undefined || OPERATIONS.includes(operation as string)) &&
    isId(loanId) &&
    (operation === 'REVERSAL' ? isId(paymentId) : paymentId === undefined) &&
    typeof amount === 'number' &&
    amount > 0 &&
    amount <= MAX_AMOUNT &&
    Number(toAmountText(amount)) === amount &&
    typeof key === 'string' &&
    UUID.test(key) &&
    typeof sub === 'string' &&
    SUBJECT.test(sub) &&
    Number.isSafeInteger(sentAt) &&
    !Number.isNaN(new Date(sentAt as number).getTime());
  return valid
    ? [
        {
          operation: operation as PaymentAttempt['operation'],
          loanId,
          amount,
          paymentId: paymentId as number | undefined,
          key,
          sub,
          sentAt: sentAt as number,
          unresolved: true,
        },
      ]
    : [];
}
