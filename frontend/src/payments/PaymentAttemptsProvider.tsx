import { useEffect, useState, type ReactNode } from 'react';
import { AttemptStoreContext } from './attempts';
import { createAttemptStore } from './attemptStore';

/** Los intentos viven sobre las pantallas para que un pago sin respuesta conserve su clave al navegar. */
export function PaymentAttemptsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createAttemptStore);

  useEffect(() => {
    // Cerrar la pestaña borra también lo guardado, por eso el navegador avisa siempre.
    const warn = (event: BeforeUnloadEvent) => {
      if (store.losesPaymentOnExit()) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [store]);

  return <AttemptStoreContext value={store}>{children}</AttemptStoreContext>;
}
