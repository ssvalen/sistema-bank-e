import type { LoanDetail, Payment } from '../api/types';
import { installmentRange } from '../loans/installments';
import { formatMoney } from '../shared/format';

/** Último pago vigente. Es el de mayor número sin reverso, aunque otro tenga una fecha posterior. */
export function lastValidPayment(payments: Payment[]): Payment | undefined {
  return payments
    .filter(({ reversal }) => !reversal)
    .reduce<Payment | undefined>((last, payment) => (last && last.id > payment.id ? last : payment), undefined);
}

/** Saldo que registró el pago vigente anterior o, si no hay, el capital aprobado. */
export function balanceAfterReversal(payment: Payment, payments: Payment[], { principal }: LoanDetail): number {
  return lastValidPayment(payments.filter(({ id }) => id < payment.id))?.principalBalanceAfter ?? principal;
}

/** Lo que vuelve a su estado anterior al revertir. */
export function reversalEffect({ kind, allocations, interestWaived = 0 }: Payment, { status }: LoanDetail): string {
  if (kind === 'PRINCIPAL') return 'El cronograma vuelve a ser el anterior al abono, con sus mismas cuotas y fechas.';
  if (kind === 'SETTLEMENT') {
    return `El préstamo vuelve a estar activo y se vuelve a cobrar el interés condonado, ${formatMoney(interestWaived)}.`;
  }
  const installments =
    allocations.length === 1
      ? `La cuota ${installmentRange(allocations)} vuelve a quedar como estaba antes del pago.`
      : `Las cuotas ${installmentRange(allocations)} vuelven a quedar como estaban antes del pago.`;
  return status === 'PAID_OFF' ? `${installments} El préstamo vuelve a estar activo.` : installments;
}
