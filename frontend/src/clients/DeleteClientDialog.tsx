import DialogContentText from '@mui/material/DialogContentText';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { api } from '../api/endpoints';
import { errorMessage, hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Client, DeletionPreview } from '../api/types';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { Loading } from '../shared/Feedback';
import { useNotify } from '../shared/notifications';

interface DeleteClientDialogProps {
  client: Client;
  onClose: () => void;
}

export function DeleteClientDialog({ client, onClose }: DeleteClientDialogProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notify = useNotify();
  const preview = useQuery(queries.deletionPreview(client.id));
  const remove = useMutation({
    mutationFn: () => api.deleteClient(client.id),
    onSuccess: async () => {
      await navigate('/clientes', { replace: true });
      queryClient.removeQueries({ queryKey: queries.client(client.id).queryKey });
      void queryClient.invalidateQueries({ queryKey: queries.clientLists });
      notify({ message: 'Cliente eliminado.' });
    },
  });

  const blocked = preview.data?.outcome === 'BLOCKED' || hasCode(remove.error, 'CLIENT_HAS_BALANCE');
  const error = preview.error ?? (blocked ? null : remove.error);

  return (
    <ConfirmDialog
      title={blocked ? 'No se puede eliminar el cliente' : 'Eliminar cliente'}
      confirmLabel="Eliminar cliente"
      blocked={blocked}
      disabled={!preview.data || preview.isFetching}
      pending={remove.isPending}
      error={error ? errorMessage(error) : undefined}
      onConfirm={() => remove.mutate()}
      onClose={onClose}
    >
      {blocked ? (
        <DialogContentText>
          {client.firstName} {client.lastName} tiene al menos un préstamo con saldo pendiente. Podrá eliminarse
          cuando todos sus préstamos estén pagados.
        </DialogContentText>
      ) : preview.data ? (
        <DialogContentText>
          {client.firstName} {client.lastName}: {consequences(preview.data)}
        </DialogContentText>
      ) : (
        !preview.error && <Loading label="Revisando solicitudes y préstamos" rows={2} />
      )}
    </ConfirmDialog>
  );
}

function consequences({ applicationCount, loanCount, outcome }: DeletionPreview): string {
  const applications = count(applicationCount, 'solicitud', 'solicitudes');
  if (outcome === 'LOGICAL') {
    return `el cliente y ${applications} dejarán de mostrarse. Se conserva el historial financiero de ${count(
      loanCount,
      'préstamo pagado',
      'préstamos pagados',
    )}. Esta acción no se puede deshacer.`;
  }
  return `se borrarán de forma definitiva el cliente y ${applications}. Esta acción no se puede deshacer.`;
}

function count(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}
