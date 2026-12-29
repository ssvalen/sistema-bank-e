import { createContext, use } from 'react';
import type { PaymentPreview } from '../api/types';

export interface PaymentAttempt {
  amount: number;
  /** Se conserva al reintentar el mismo monto. */
  key: string;
  preview: PaymentPreview;
  /** El pago se envió y no se sabe si quedó registrado. */
  unresolved: boolean;
}

export interface PaymentAttempts {
  byLoan: Record<number, PaymentAttempt>;
  set: (loanId: number, attempt: PaymentAttempt | null) => void;
}

export const PaymentAttemptsContext = createContext<PaymentAttempts | null>(null);

export function usePaymentAttempts(): PaymentAttempts {
  const attempts = use(PaymentAttemptsContext);
  if (!attempts) throw new Error('Falta PaymentAttemptsProvider');
  return attempts;
}
