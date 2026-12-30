/** sessionStorage puede estar bloqueado por el navegador y la aplicación debe funcionar sin él. */
export const tabStorage = {
  read(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },

  /** Indica si el valor quedó guardado. */
  write(key: string, value: string): boolean {
    try {
      sessionStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },

  remove(key: string): void {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Sin almacenamiento no hay nada que borrar.
    }
  },
};
