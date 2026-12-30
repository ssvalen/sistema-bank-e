import { useEffect, useState } from 'react';

const DELAY_MS = 350;

/** Devuelve el valor cuando deja de cambiar, para no consultar en cada tecla. */
export function useDelayed(value: string): string {
  const [delayed, setDelayed] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDelayed(value), DELAY_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return delayed;
}
