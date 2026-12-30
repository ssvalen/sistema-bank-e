import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api } from '../api/endpoints';
import { errorMessage, hasCode, isOutcomeUnknown } from '../api/errors';
import { queries } from '../api/queries';
import type { Applicant, Application, Client } from '../api/types';
import { AmountList } from '../shared/AmountList';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { useNotify } from '../shared/notifications';
import { useFocusRecovery } from '../shared/pageTitle';
import { documentText } from './documentMatch';
import { DocumentWarning } from './DocumentWarning';
import { useApplicationRefresh } from './useApplicationRefresh';

interface LinkClientDialogProps {
  application: Application;
  applicant: Applicant;
  client: Client;
  onClose: () => void;
  /** Otra persona la vinculó antes. */
  onAlreadyLinked: () => void;
}

/** Vincula la solicitud a un cliente después de declarar que se comprobó la identidad. */
export function LinkClientDialog({ application, applicant, client, onClose, onAlreadyLinked }: LinkClientDialogProps) {
  const queryClient = useQueryClient();
  const refresh = useApplicationRefresh();
  const notify = useNotify();
  const [checked, setChecked] = useState(false);
  const uncertain = useRef(false);
  // Al terminar desaparece el botón que abrió el diálogo.
  useFocusRecovery();

  function linked(updated: Application) {
    refresh(updated);
    notify({ message: 'Solicitud vinculada. Ya se puede aprobar.' });
    onClose();
  }

  const link = useMutation({
    mutationFn: () => api.verify(application.id, client.id, application.version),
    onSuccess: linked,
    onError: async (error) => {
      if (isOutcomeUnknown(error)) uncertain.current = true;
      if (!hasCode(error, 'ALREADY_VERIFIED')) return;
      const current = await queryClient
        .fetchQuery({ ...queries.application(application.id), staleTime: 0 })
        .catch(() => undefined);
      // Un intento anterior sin respuesta pudo haberla vinculado.
      if (uncertain.current && current?.clientId === client.id) return linked(current);
      refresh();
      onAlreadyLinked();
      onClose();
    },
  });
  const full = hasCode(link.error, 'TOO_MANY_OPEN_APPLICATIONS');
  const changed = hasCode(link.error, 'VERSION_CONFLICT', 'NOT_ASSIGNEE', 'APPLICATION_ALREADY_DECIDED');
  const blocked = full || changed;
  const person = (
    <>
      <b>
        {client.firstName} {client.lastName}
      </b>
      , {documentText(client)}
    </>
  );

  return (
    <ConfirmDialog
      title={`Vincular la solicitud ${application.id}`}
      confirmLabel="Vincular cliente"
      color="primary"
      disabled={!checked}
      blocked={blocked}
      pending={link.isPending}
      error={link.error && !blocked && !hasCode(link.error, 'ALREADY_VERIFIED') ? errorMessage(link.error) : undefined}
      onConfirm={() => link.mutate()}
      onClose={() => {
        if (changed || uncertain.current) refresh();
        onClose();
      }}
    >
      {blocked ? (
        <>
          <Alert severity="error" sx={{ mb: 2 }}>
            <AlertTitle>No se vinculó la solicitud</AlertTitle>
            {full
              ? 'El cliente ya tiene el máximo de solicitudes en proceso. Apruebe o rechace alguna antes de vincular esta.'
              : errorMessage(link.error)}
          </Alert>
          <Typography>Se intentó vincular a {person}.</Typography>
        </>
      ) : (
        <>
          <Typography>
            Quedará vinculada a {person}. <b>La vinculación no se puede cambiar.</b>
          </Typography>
          <Box sx={{ my: 1.5 }}>
            <AmountList
              items={[
                { label: 'Documento declarado', value: documentText(applicant) },
                { label: 'Documento del cliente', value: documentText(client) },
              ]}
            />
          </Box>
          <DocumentWarning applicant={applicant} client={client} />
          <FormControlLabel
            label="Comprobé la identidad de la persona"
            sx={{ mt: 1.5 }}
            control={
              <Checkbox
                checked={checked}
                disabled={link.isPending}
                onChange={(event) => setChecked(event.target.checked)}
              />
            }
          />
        </>
      )}
    </ConfirmDialog>
  );
}
