import type { Allocation, Payment, PaymentKind } from '../api/types';
import { formatMoney } from '../shared/format';
import type { Operation, PaymentAttempt } from './attemptStore';

export function paymentSubtitle(loanId: number, clientName?: string): string {
  return clientName ? `Préstamo ${loanId}, ${clientName}` : `Préstamo ${loanId}`;
}

/** Oculta lo señalado en el calendario si no se sabe si la operación ya se aplicó. */
const isUncertain = (attempt: PaymentAttempt) => attempt.unresolved && !attempt.sending;

/** Cuotas que cubre un cobro por confirmar. */
export function coveredInstallments(attempt: PaymentAttempt | undefined): Allocation[] | undefined {
  if (!attempt || isUncertain(attempt)) return undefined;
  return (attempt.preview ?? attempt.quote)?.allocations;
}

/** Vencimiento de la última cuota que queda con un abono por confirmar. */
export function lastDueDateAfter(attempt: PaymentAttempt | undefined): string | undefined {
  if (!attempt || isUncertain(attempt)) return undefined;
  return attempt.prepayment?.after.lastDueDate;
}

export const KIND_LABEL: Record<PaymentKind, string> = {
  REGULAR: 'Pago',
  SETTLEMENT: 'Liquidación',
  PRINCIPAL: 'Abono a capital',
};

const RECEIPT_NAME: Record<PaymentKind, string> = {
  REGULAR: 'Recibo de pago',
  SETTLEMENT: 'Recibo de liquidación',
  PRINCIPAL: 'Recibo de abono a capital',
};

export const receiptName = ({ kind }: Pick<Payment, 'kind'>) => RECEIPT_NAME[kind];

interface OperationText {
  /** Con artículo, como "un pago". */
  one: string;
  retry: string;
  /** Por ejemplo, "Reintentar pago de Q500.00". */
  subject: (attempt: PaymentAttempt) => string;
  unknown: string;
  safeRetry: string;
  /** Se muestra al volver a enviar una operación. */
  resend: string;
  rejected: string;
  discard: string;
  discardWarning: string;
}

const NOT_TWICE = 'no se cobrará dos veces.';
const sameReceipt = `Reintentar es seguro. Si ya se registró, recibirá el mismo recibo y ${NOT_TWICE}`;
const withAmount = (noun: string) => (attempt: PaymentAttempt) => `${noun} de ${formatMoney(attempt.amount)}`;

const OPERATION_TEXT: Record<Operation, OperationText> = {
  PAYMENT: {
    one: 'un pago',
    retry: 'Reintentar pago',
    subject: withAmount('pago'),
    unknown: `No se sabe si el pago quedó registrado. ${sameReceipt}`,
    safeRetry: `Puede reintentar sin riesgo. Si ya quedó registrado, ${NOT_TWICE}`,
    resend: `Se enviará el mismo pago. Si ya quedó registrado, recibirá su recibo y ${NOT_TWICE}`,
    rejected: 'El pago no quedó registrado.',
    discard: 'Descartar intento de pago',
    discardWarning:
      'El pago pudo haber quedado registrado. Revise el historial de pagos antes de cobrar de nuevo, porque un intento nuevo se registrará como otro pago.',
  },
  SETTLEMENT: {
    one: 'una liquidación',
    retry: 'Reintentar liquidación',
    subject: withAmount('liquidación'),
    unknown: `No se sabe si la liquidación quedó registrada. ${sameReceipt}`,
    safeRetry: `Puede reintentar sin riesgo. Si ya quedó registrada, ${NOT_TWICE}`,
    resend: `Se enviará la misma liquidación. Si ya quedó registrada, recibirá su recibo y ${NOT_TWICE}`,
    rejected: 'La liquidación no quedó registrada.',
    discard: 'Descartar intento de liquidación',
    discardWarning:
      'La liquidación pudo haber quedado registrada. Revise el estado del préstamo y su historial de pagos antes de cobrar de nuevo.',
  },
  PREPAYMENT: {
    one: 'un abono a capital',
    retry: 'Reintentar abono',
    subject: withAmount('abono a capital'),
    unknown: `No se sabe si el abono quedó registrado. ${sameReceipt}`,
    safeRetry: `Puede reintentar sin riesgo. Si ya quedó registrado, ${NOT_TWICE}`,
    resend: `Se enviará el mismo abono. Si ya quedó registrado, recibirá su recibo y ${NOT_TWICE}`,
    rejected: 'El abono no quedó registrado.',
    discard: 'Descartar intento de abono',
    discardWarning:
      'El abono pudo haber quedado registrado. Revise el historial de pagos antes de cobrar de nuevo, porque un intento nuevo se registrará como otro abono.',
  },
  REVERSAL: {
    one: 'un reverso',
    retry: 'Reintentar reverso',
    subject: ({ paymentId }) => `reverso del recibo ${paymentId}`,
    unknown:
      'No se sabe si el reverso quedó registrado. Reintentar es seguro. Si ya se registró, no se hará dos veces.',
    safeRetry: 'Puede reintentar sin riesgo. Si ya quedó registrado, no se hará dos veces.',
    resend: 'Se enviará el mismo reverso. Si ya quedó registrado, no se hará dos veces.',
    rejected: 'Este reverso no quedó registrado.',
    discard: 'Descartar intento de reverso',
    discardWarning:
      'El reverso pudo haber quedado registrado. Revise en el historial de pagos si el recibo figura como revertido.',
  },
};

export const operationText = ({ operation = 'PAYMENT' }: { operation?: Operation }) =>
  OPERATION_TEXT[operation];

/** Título del aviso de una operación sin respuesta. */
export function unresolvedTitle(attempt: PaymentAttempt): string {
  const { subject } = operationText(attempt);
  const article = attempt.operation === 'SETTLEMENT' ? 'una' : 'un';
  return `Hay ${article} ${subject(attempt)} sin confirmar en el préstamo ${attempt.loanId}`;
}

/** Aviso para quien no puede reintentarla. No incluye el importe. */
export function pendingCheckTitle(attempt: PaymentAttempt): string {
  return `Hay ${operationText(attempt).one} por verificar en el préstamo ${attempt.loanId}`;
}
