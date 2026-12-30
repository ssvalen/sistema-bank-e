import type { InboxSearch } from '../api/endpoints';
import type { InboxAssignment, InboxSort } from '../api/types';
import type { Sort } from '../shared/ResponsiveTable';

export const PAGE_SIZES = [20, 50, 100];

/** Columna de la tabla que corresponde a cada orden del servidor. */
export const SORT_HEADER: Record<InboxSort, string> = {
  ID: 'Solicitud',
  CLIENT: 'Cliente y destino',
  PRODUCT: 'Modelo',
  AMOUNT: 'Monto y plazo',
  CREATED: 'Registrada',
  ASSIGNEE: 'Responsable',
};

const SORTS = Object.keys(SORT_HEADER) as InboxSort[];

export function toSort({ sort, direction }: InboxSearch): Sort {
  return { header: SORT_HEADER[sort], direction: direction === 'ASC' ? 'asc' : 'desc' };
}

export function fromSort({ header, direction }: Sort): Pick<InboxSearch, 'sort' | 'direction'> {
  return {
    sort: SORTS.find((key) => SORT_HEADER[key] === header) ?? 'CREATED',
    direction: direction === 'asc' ? 'ASC' : 'DESC',
  };
}

const oneOf = <Value extends string>(text: string | null, values: readonly Value[], fallback: Value): Value =>
  values.find((value) => value === text) ?? fallback;

const positive = (text: string | null) => (text && /^[1-9]\d{0,8}$/.test(text) ? Number(text) : undefined);

/** Lee la búsqueda de la dirección y descarta lo que no sea válido para el rol. */
export function readSearch(params: URLSearchParams, assignments: readonly InboxAssignment[]): InboxSearch {
  const size = positive(params.get('filas'));
  return {
    assignment: oneOf(params.get('responsable'), assignments, 'ALL'),
    productId: positive(params.get('modelo')),
    sort: oneOf(params.get('orden'), SORTS, 'CREATED'),
    direction: oneOf(params.get('sentido'), ['ASC', 'DESC'] as const, 'ASC'),
    page: (positive(params.get('pagina')) ?? 1) - 1,
    size: size && PAGE_SIZES.includes(size) ? size : PAGE_SIZES[0],
  };
}

/** Escribe en la dirección solo lo que difiere de lo inicial. No lleva datos personales. */
export function writeSearch({ assignment, productId, sort, direction, page, size }: InboxSearch): URLSearchParams {
  const params = new URLSearchParams();
  if (assignment !== 'ALL') params.set('responsable', assignment);
  if (productId !== undefined) params.set('modelo', String(productId));
  if (sort !== 'CREATED') params.set('orden', sort);
  if (direction !== 'ASC') params.set('sentido', direction);
  if (page > 0) params.set('pagina', String(page + 1));
  if (size !== PAGE_SIZES[0]) params.set('filas', String(size));
  return params;
}
