import { useQueryClient } from '@tanstack/react-query';
import { queries } from '../api/queries';
import type { Application } from '../api/types';

/** Vuelve a consultar el buzón, las fichas y los contadores. Usa la respuesta recibida, si la hay. */
export function useApplicationRefresh() {
  const queryClient = useQueryClient();
  return (updated?: Application) => {
    if (updated) queryClient.setQueryData(queries.application(updated.id).queryKey, updated);
    void queryClient.invalidateQueries({ queryKey: queries.allApplications });
    void queryClient.invalidateQueries({ queryKey: queries.allClientApplications });
  };
}
