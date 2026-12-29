import type { PaymentPreview } from '../api/types';
import { toAmountText } from '../shared/amount';
import { tabStorage } from '../shared/tabStorage';

const KEY = 'pagos-sin-confirmar';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const SUBJECT = /^[\w-]{1,64}$/;
const MAX_AMOUNT = 9_999_999_999_999.99;

export interface PaymentAttempt {
  loanId: number;
  amount: number;
  /** Se conserva al reintentar el mismo monto. */
  key: string;
  /** Identificador del cajero: solo él puede reintentar. */
  sub: string;
  sentAt: number;
  /** El pago se envió y no se sabe si quedó registrado. */
  unresolved: boolean;
  /** Hay una petición en curso en esta página. */
  sending?: boolean;
  /** No se guarda, por eso falta después de recargar. */
  preview?: PaymentPreview;
}

export type AttemptStore = ReturnType<typeof createAttemptStore>;

/** Intentos de pago. Los que no tienen respuesta se copian a sessionStorage para sobrevivir a una recarga. */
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
      JSON.stringify(unresolved.map(({ loanId, amount, key, sentAt, sub }) => ({ loanId, amount, key, sentAt, sub }))),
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
    /** La salida es para volver a iniciar sesión: con el intento guardado no hace falta advertir. */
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

// El contenido pudo alterarse desde el navegador: lo que no tiene el formato exacto se descarta.
function parse(value: unknown): PaymentAttempt[] {
  if (typeof value !== 'object' || value === null) return [];
  const { loanId, amount, key, sentAt, sub } = value as Record<string, unknown>;
  const valid =
    Number.isSafeInteger(loanId) &&
    (loanId as number) > 0 &&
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
    ? [{ loanId: loanId as number, amount, key, sub, sentAt: sentAt as number, unresolved: true }]
    : [];
}
