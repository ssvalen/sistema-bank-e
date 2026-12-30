import type { Dispatch, SetStateAction } from 'react';
import type { ClientSearch } from '../api/endpoints';

export const INITIAL_CLIENT_SEARCH: ClientSearch = { search: '', page: 0, size: 20 };

export interface ClientListContext {
  search: ClientSearch;
  setSearch: Dispatch<SetStateAction<ClientSearch>>;
  /** Vista compacta de las tablas. */
  dense: boolean;
  setDense: Dispatch<SetStateAction<boolean>>;
}
