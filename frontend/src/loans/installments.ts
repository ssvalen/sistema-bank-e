import type { Allocation, Installment, LoanDetail } from '../api/types';
import { formatDate } from '../shared/format';
import { INSTALLMENT_STATUS_LABEL } from '../shared/labels';
import { isOverdue } from './overdue';

export type InstallmentKind = 'paid' | 'overdue' | 'current' | 'covered' | 'later';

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

/** La próxima cuota es la que está en curso solo si todavía se puede cobrar: si no, la de este período ya se pagó. */
export function isCurrent(installment: Installment, loan: LoanDetail): boolean {
  return installment.number === loan.nextInstallment?.number && loan.maxPayable > loan.overdueAmount;
}

/** Clasifica cada cuota para el calendario, con las que cubre un pago por confirmar. */
export function calendarInstallments(loan: LoanDetail, allocations: Allocation[] = []): CalendarInstallment[] {
  return loan.schedule.map((installment) => {
    const { number, dueDate, status, principalPaid, interestPaid, totalDue } = installment;
    const allocation = allocations.find((item) => item.installmentNumber === number);
    const overdue = isOverdue(installment, loan);
    const current = isCurrent(installment, loan);
    const state = allocation
      ? coverageLabel(allocation, installment)
      : INSTALLMENT_STATUS_LABEL[status].toLowerCase() + (overdue ? ', en atraso' : current ? ', en curso' : '');
    return {
      number,
      year: dueDate.slice(0, 4),
      month: Number(dueDate.slice(5, 7)),
      kind: allocation ? 'covered' : status === 'PAID' ? 'paid' : overdue ? 'overdue' : current ? 'current' : 'later',
      paidFraction: status === 'PARTIAL' && !allocation ? (principalPaid + interestPaid) / totalDue : 0,
      label: `Cuota ${number}, vence ${formatDate(dueDate)}, ${state}`,
    };
  });
}

const cents = (amount: number) => Math.round(amount * 100);

function coverageLabel({ principal, interest }: Allocation, { pendingAmount }: Installment): string {
  return cents(principal) + cents(interest) < cents(pendingAmount)
    ? 'la cubre en parte este pago'
    : 'la cubre este pago';
}

/** Números de cuota en texto: "1", "2 y 3" o "3 a 5". Un pago siempre cubre cuotas seguidas. */
export function installmentRange(allocations: Allocation[]): string {
  const numbers = allocations.map(({ installmentNumber }) => installmentNumber).sort((a, b) => a - b);
  const [first, last] = [numbers[0], numbers[numbers.length - 1]];
  if (numbers.length <= 1) return String(first ?? '');
  return numbers.length === 2 ? `${first} y ${last}` : `${first} a ${last}`;
}
