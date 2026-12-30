import type { Allocation, Installment, LoanDetail } from '../api/types';
import { formatDate } from '../shared/format';
import { INSTALLMENT_STATUS_LABEL } from '../shared/labels';
import { isOverdue } from './overdue';

export type InstallmentKind = 'paid' | 'overdue' | 'current' | 'covered' | 'waived' | 'removed' | 'later';

export interface CalendarInstallment {
  number: number;
  year: string;
  /** De 1 a 12. */
  month: number;
  kind: InstallmentKind;
  /** Parte ya pagada, de 0 a 1. Solo para dibujar la franja de un pago parcial. */
  paidFraction: number;
  label: string;
}

/** La próxima cuota es la que está en curso solo si todavía se puede cobrar. Si no, la de este período ya se pagó. */
export function isCurrent(installment: Installment, loan: LoanDetail): boolean {
  return installment.number === loan.nextInstallment?.number && loan.maxPayable > loan.overdueAmount;
}

/** Efecto de una operación por confirmar sobre las cuotas. */
export interface CalendarEffect {
  /** Cuotas que cubre un cobro. */
  allocations?: Allocation[];
  /** Vencimiento de la última cuota que deja un abono. Las posteriores desaparecen. */
  lastDueDate?: string;
}

/** Clasifica cada cuota para el calendario, con el efecto de una operación por confirmar. */
export function calendarInstallments(
  loan: LoanDetail,
  { allocations = [], lastDueDate }: CalendarEffect = {},
): CalendarInstallment[] {
  return loan.schedule.map((installment) => {
    const { number, dueDate, status, principalPaid, interestPaid, interestWaived, totalDue } = installment;
    const allocation = allocations.find((item) => item.installmentNumber === number);
    const overdue = isOverdue(installment, loan);
    const current = isCurrent(installment, loan);
    const kind: InstallmentKind = allocation
      ? 'covered'
      : status === 'PAID'
        ? interestWaived > 0
          ? 'waived'
          : 'paid'
        : lastDueDate !== undefined && dueDate > lastDueDate
          ? 'removed'
          : overdue
            ? 'overdue'
            : current
              ? 'current'
              : 'later';
    const state = allocation
      ? coverageLabel(allocation, installment)
      : INSTALLMENT_STATUS_LABEL[status].toLowerCase() + (STATE_NOTE[kind] ?? '');
    return {
      number,
      year: dueDate.slice(0, 4),
      month: Number(dueDate.slice(5, 7)),
      kind,
      paidFraction: status === 'PARTIAL' && !allocation ? (principalPaid + interestPaid) / totalDue : 0,
      label: `Cuota ${number}, vence ${formatDate(dueDate)}, ${state}`,
    };
  });
}

const STATE_NOTE: Partial<Record<InstallmentKind, string>> = {
  overdue: ', en atraso',
  current: ', en curso',
  waived: ' con interés condonado',
  removed: ', desaparece con este abono',
};

const cents = (amount: number) => Math.round(amount * 100);

function coverageLabel({ principal, interest }: Allocation, { pendingAmount }: Installment): string {
  return cents(principal) + cents(interest) < cents(pendingAmount)
    ? 'la cubre en parte este pago'
    : 'la cubre este pago';
}

/** Números de cuota en texto, como "1", "2 y 3" o "3 a 5". Un pago siempre cubre cuotas seguidas. */
export function installmentRange(allocations: Allocation[]): string {
  const numbers = allocations.map(({ installmentNumber }) => installmentNumber).sort((a, b) => a - b);
  const [first, last] = [numbers[0], numbers[numbers.length - 1]];
  if (numbers.length <= 1) return String(first ?? '');
  return numbers.length === 2 ? `${first} y ${last}` : `${first} a ${last}`;
}
