import type { ComponentType } from 'react';

const PORTAL = /^\/(solicitar|seguimiento)(\/|$)/i;

/** Elige qué aplicación abrir. El portal público se descarga aparte y nunca carga la sesión del personal. */
export function loadRoot(pathname: string): Promise<ComponentType> {
  return PORTAL.test(pathname)
    ? import('./portal/Portal').then((module) => module.Portal)
    : import('./App').then((module) => module.App);
}
