import { createContext, useContext } from 'react';

export interface Notification {
  message: string;
  link?: { to: string; label: string };
}

export const NotifyContext = createContext<(notification: Notification) => void>(() => {});

export function useNotify() {
  return useContext(NotifyContext);
}
