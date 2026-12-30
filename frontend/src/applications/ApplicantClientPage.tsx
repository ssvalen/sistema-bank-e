import Alert from '@mui/material/Alert';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/endpoints';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import { useCurrentUser } from '../auth/user';
import { toFormValues } from '../clients/clientFields';
import { ClientForm } from '../clients/ClientForm';
import { NoPermission, NotFoundPage } from '../layout/MessagePages';
import { LoadError, Loading } from '../shared/Feedback';
import { useNotify } from '../shared/notifications';
import { PageHeader } from '../shared/PageHeader';
import { Panel } from '../shared/Panel';
import { useRouteId } from '../shared/routeId';

/** Registra como cliente a quien envió la solicitud, a partir de lo que declaró. */
export function ApplicantClientPage() {
  const { canManage } = useCurrentUser();
  const id = useRouteId();
  if (!canManage) return <NoPermission page />;
  return id === null ? <NotFoundPage /> : <ApplicantClient key={id} id={id} />;
}

function ApplicantClient({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notify = useNotify();
  const { data: applicant, error, refetch } = useQuery(queries.applicant(id));
  const back = `/solicitudes/${id}`;
  // Ya está vinculada y no hace falta registrar a nadie.
  const verified = applicant?.verified === true;
  useEffect(() => {
    if (verified) void navigate(back, { replace: true });
  }, [verified, navigate, back]);

  if (applicant === null || hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  return (
    <>
      <PageHeader
        title="Nuevo cliente"
        parents={[
          { label: 'Solicitudes', to: '/solicitudes' },
          { label: `Solicitud ${id}`, to: back },
        ]}
      >
        <span>Para la solicitud {id}, recibida por el portal</span>
      </PageHeader>
      {applicant && !verified ? (
        <>
          <Alert severity="info">
            El formulario trae los datos que declaró la persona. Compárelos con su documento y corrija lo que haga
            falta. Registrar al cliente no vincula la solicitud: ese es el paso siguiente.
          </Alert>
          <ClientForm
            defaultValues={toFormValues(applicant)}
            submitLabel="Registrar cliente"
            cancelTo={back}
            save={api.createClient}
            onSaved={(client) => {
              queryClient.setQueryData(queries.client(client.id).queryKey, client);
              void queryClient.invalidateQueries({ queryKey: queries.clientLists });
              // Se quita lo guardado para no mostrar por un momento que nadie tiene ese documento.
              queryClient.removeQueries({ queryKey: queries.applicant(id).queryKey });
              notify({ message: 'Cliente registrado. Falta vincular la solicitud.' });
              void navigate(back, { replace: true });
            }}
          />
        </>
      ) : error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Panel>
          <Loading label="Cargando datos declarados" rows={6} />
        </Panel>
      )}
    </>
  );
}
