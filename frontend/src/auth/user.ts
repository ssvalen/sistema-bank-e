import { createContext, useContext } from 'react';
import type { Me, Role } from '../api/types';

export interface CurrentUser {
  displayName: string;
  roles: Role[];
  canManage: boolean;
  canPay: boolean;
  canDelete: boolean;
  /** Asigna solicitudes y administra los modelos de préstamo. */
  canSupervise: boolean;
}

export function toCurrentUser({ displayName, roles }: Me): CurrentUser {
  return {
    displayName,
    roles,
    canManage: roles.includes('OFFICER') || roles.includes('SUPERVISOR'),
    canPay: roles.includes('CASHIER'),
    canDelete: roles.includes('SUPERVISOR'),
    canSupervise: roles.includes('SUPERVISOR'),
  };
}

export const UserContext = createContext<CurrentUser | null>(null);

export function useCurrentUser(): CurrentUser {
  const user = useContext(UserContext);
  if (!user) throw new Error('Falta UserGate');
  return user;
}
