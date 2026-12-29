const KEY = 'ruta-solicitada';
const INTERNAL_PATH = /^\/(?!\/)[\w/-]*$/;

/** Guarda solo la ruta, sin parámetros, para volver a ella tras iniciar sesión. */
export function rememberPath(path: string): void {
  if (path !== '/' && INTERNAL_PATH.test(path)) sessionStorage.setItem(KEY, path);
}

export function takePath(): string {
  const path = sessionStorage.getItem(KEY);
  forgetPath();
  return path && INTERNAL_PATH.test(path) ? path : '/';
}

export function forgetPath(): void {
  sessionStorage.removeItem(KEY);
}
