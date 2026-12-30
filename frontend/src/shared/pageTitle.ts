import { useEffect } from 'react';

export const PAGE_TITLE_ID = 'titulo-pagina';

/** Lleva el foco al título si el control que lo tenía ya no existe, para no perder el lugar. */
export function recoverFocus(): void {
  if (document.activeElement === document.body) document.getElementById(PAGE_TITLE_ID)?.focus();
}

/** Recupera el foco perdido cuando cambia `state` o al quitar el componente. */
export function useFocusRecovery(state?: unknown): void {
  useEffect(() => () => queueMicrotask(recoverFocus), [state]);
}
