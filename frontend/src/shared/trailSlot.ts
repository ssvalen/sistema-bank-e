import { createContext } from 'react';

/** Lugar de la barra superior donde cada página coloca su ruta. */
export const TrailSlot = createContext<HTMLElement | null>(null);
