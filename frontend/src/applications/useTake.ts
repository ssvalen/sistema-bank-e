import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '../api/endpoints';
import { errorMessage, hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Application } from '../api/types';
import { useNotify } from '../shared/notifications';
import { useApplicationRefresh } from './useApplicationRefresh';

export interface TakeProblem {
  title: string;
  text: string;
  /** Solicitud que se puede revisar aunque la tenga otra persona. */
  reviewId?: number;
}

/** Toma una solicitud sin responsable y explica por qué no se pudo. */
export function useTake(onTaken?: (application: Application) => void) {
  const queryClient = useQueryClient();
  const refresh = useApplicationRefresh();
  const notify = useNotify();
  const [problem, setProblem] = useState<TakeProblem | null>(null);

  function taken(application: Application) {
    refresh(application);
    notify({ message: `La solicitud ${application.id} quedó asignada a usted.` });
    onTaken?.(application);
  }

  const { mutate, isPending, variables } = useMutation({
    mutationFn: ({ id, version }: Application) => api.take(id, version),
    onMutate: () => setProblem(null),
    onSuccess: taken,
    onError: async (error, { id }) => {
      let holder: string | null | undefined;
      if (hasCode(error, 'APPLICATION_ALREADY_ASSIGNED')) {
        const current = await queryClient
          .fetchQuery({ ...queries.application(id), staleTime: 0 })
          .catch(() => undefined);
        // Un intento anterior sin respuesta pudo haberla asignado.
        if (current?.assignedToMe) return taken(current);
        holder = current?.assignedTo;
      }
      refresh();
      setProblem(describe(error, id, holder));
    },
  });

  return { take: mutate, takingId: isPending ? variables.id : undefined, problem };
}

function describe(error: unknown, id: number, holder?: string | null): TakeProblem {
  if (hasCode(error, 'APPLICATION_ALREADY_ASSIGNED')) {
    return {
      title: `${holder ?? 'Otra persona'} tomó la solicitud ${id} antes que usted`,
      text: `La información ya está actualizada. Puede revisarla, pero la decisión le corresponde a ${holder ?? 'esa persona'}.`,
      reviewId: id,
    };
  }
  if (hasCode(error, 'VERSION_CONFLICT')) {
    return {
      title: `La solicitud ${id} cambió mientras la revisaba`,
      text: 'La información ya está actualizada. Revísela e intente tomarla de nuevo.',
    };
  }
  return { title: `No se pudo tomar la solicitud ${id}`, text: errorMessage(error) };
}
