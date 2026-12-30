import { tabStorage } from '../shared/tabStorage';

const KEY = 'ruta-solicitada';
const INTERNAL_PATH = /^\/(?!\/)[\w/-]*$/;

/** Guarda solo la ruta, sin parámetros, para volver a ella tras iniciar sesión. */
export function rememberPath(path: string): void {
  if (path !== '/' && INTERNAL_PATH.test(path)) tabStorage.write(KEY, path);
}

export function takePath(): string {
  const path = tabStorage.read(KEY);
  forgetPath();
  return path && INTERNAL_PATH.test(path) ? path : '/';
}

export function forgetPath(): void {
  tabStorage.remove(KEY);
}
