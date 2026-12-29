import { createContext, useContext } from 'react';

export interface Notification {
  message: string;
  severity?: 'success' | 'info' | 'error';
  link?: { to: string; label: string };
}

export const NotifyContext = createContext<(notification: Notification) => void>(() => {});

export function useNotify() {
  return useContext(NotifyContext);
}
