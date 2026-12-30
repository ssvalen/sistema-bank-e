import { createContext, use, useSyncExternalStore } from 'react';
import type { AttemptStore, PaymentAttempt } from './attemptStore';

export const AttemptStoreContext = createContext<AttemptStore | null>(null);

export function useAttemptStore(): AttemptStore {
  const store = use(AttemptStoreContext);
  if (!store) throw new Error('Falta PaymentAttemptsProvider');
  return store;
}

export function usePaymentAttempts(): readonly PaymentAttempt[] {
  const store = useAttemptStore();
  return useSyncExternalStore(store.subscribe, store.snapshot);
}
