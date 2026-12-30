import { useParams } from 'react-router';

/** Identificador de la ruta, o `null` si no es un número válido. */
export function useRouteId(): number | null {
  const { id = '' } = useParams();
  return /^[1-9]\d{0,14}$/.test(id) ? Number(id) : null;
}
