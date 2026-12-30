import type { LoanDetail } from '../api/types';

/** Condiciones para abonar a capital, leídas del cronograma. La respuesta del servidor es la que decide. */
export function prepaymentConditions(loan: LoanDetail) {
  const next = loan.nextInstallment;
  const currentPaid = loan.maxPayable <= loan.overdueAmount;
  return {
    noOverdue: loan.overdueAmount <= 0,
    currentPaid,
    hasLater: Boolean(next) && (currentPaid || loan.schedule.some(({ number }) => number > next!.number)),
  };
}

/** Motivo por el que hoy no se puede abonar, o `null` si se puede. */
export function prepaymentBlock(loan: LoanDetail): string | null {
  const { noOverdue, currentPaid, hasLater } = prepaymentConditions(loan);
  if (!noOverdue) return 'Primero hay que pagar las cuotas vencidas.';
  if (!currentPaid) return 'Primero hay que pagar la cuota en curso.';
  return hasLater ? null : 'No quedan cuotas después de la cuota en curso.';
}

/** Motivo por el que no se ofrece la liquidación, o `null` si se puede. */
export function settlementBlock(loan: LoanDetail): string | null {
  return prepaymentConditions(loan).hasLater
    ? null
    : 'No quedan cuotas después de la cuota en curso. Basta un pago normal.';
}
