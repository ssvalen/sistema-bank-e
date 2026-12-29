import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PaymentAttemptsContext, type PaymentAttempt } from './attempts';

/** Los intentos viven sobre las pantallas para que un pago sin respuesta conserve su clave al navegar. */
export function PaymentAttemptsProvider({ children }: { children: ReactNode }) {
  const [byLoan, setByLoan] = useState<Record<number, PaymentAttempt>>({});

  const set = useCallback((loanId: number, attempt: PaymentAttempt | null) => {
    setByLoan((current) => {
      const next = { ...current };
      if (attempt) next[loanId] = attempt;
      else delete next[loanId];
      return next;
    });
  }, []);

  const unresolved = Object.values(byLoan).some((attempt) => attempt.unresolved);
  useEffect(() => {
    if (!unresolved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unresolved]);

  const value = useMemo(() => ({ byLoan, set }), [byLoan, set]);
  return <PaymentAttemptsContext value={value}>{children}</PaymentAttemptsContext>;
}
