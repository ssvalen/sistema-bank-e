import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../api/endpoints';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NoPermission, NotFoundPage } from '../layout/MessagePages';
import { LoadError, Loading } from '../shared/Feedback';
import { DOCUMENT_LABEL } from '../shared/labels';
import { useNotify } from '../shared/notifications';
import { PageHeader } from '../shared/PageHeader';
import { Panel } from '../shared/Panel';
import { useRouteId } from '../shared/routeId';
import { ClientForm } from './ClientForm';
import { EMPTY_CLIENT, toFormValues } from './clientFields';

const CLIENTS = { label: 'Clientes', to: '/clientes' };

function useSaved(message: string) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notify = useNotify();
  return (client: Client) => {
    queryClient.setQueryData(queries.client(client.id).queryKey, client);
    void queryClient.invalidateQueries({ queryKey: queries.clientLists });
    notify({ message });
    void navigate(`/clientes/${client.id}`, { replace: true });
  };
}

export function NewClientPage() {
  const { canManage } = useCurrentUser();
  const onSaved = useSaved('Cliente registrado.');
  if (!canManage) return <NoPermission page />;
  return (
    <>
      <PageHeader title="Nuevo cliente" parents={[CLIENTS]} />
      <ClientForm
        defaultValues={EMPTY_CLIENT}
        submitLabel="Registrar cliente"
        cancelTo="/clientes"
        save={api.createClient}
        onSaved={onSaved}
      />
    </>
  );
}

export function EditClientPage() {
  const { canManage } = useCurrentUser();
  const id = useRouteId();
  if (id === null) return <NotFoundPage />;
  return canManage ? <EditClient key={id} id={id} /> : <NoPermission page />;
}

function EditClient({ id }: { id: number }) {
  const { data, error, isFetchedAfterMount, refetch } = useQuery(queries.client(id));
  const onSaved = useSaved('Cambios guardados.');

  if (hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  const name = data && `${data.firstName} ${data.lastName}`;
  return (
    <>
      <PageHeader
        title="Editar cliente"
        crumb="Editar"
        parents={[CLIENTS, { label: name ?? 'Cliente', to: `/clientes/${id}` }]}
      >
        {data && (
          <>
            <b>{name}</b>
            <span>
              {DOCUMENT_LABEL[data.documentType]} {data.documentNumber}
            </span>
          </>
        )}
      </PageHeader>
      {data && isFetchedAfterMount ? (
        <EditForm initial={data} onSaved={onSaved} />
      ) : error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Panel>
          <Loading label="Cargando cliente" rows={6} />
        </Panel>
      )}
    </>
  );
}

// La versión se fija al abrir el formulario para que una recarga en segundo plano no oculte un conflicto.
function EditForm({ initial, onSaved }: { initial: Client; onSaved: (client: Client) => void }) {
  const queryClient = useQueryClient();
  const [client, setClient] = useState(initial);
  const [loads, setLoads] = useState(0);
  const [reloadError, setReloadError] = useState<unknown>(null);

  async function reload() {
    try {
      setClient(await queryClient.fetchQuery({ ...queries.client(client.id), staleTime: 0 }));
      setLoads((value) => value + 1);
      setReloadError(null);
    } catch (error) {
      setReloadError(error);
    }
  }

  return (
    <>
      {reloadError !== null && <LoadError error={reloadError} onRetry={() => void reload()} />}
      <ClientForm
        key={loads}
        defaultValues={toFormValues(client)}
        submitLabel="Guardar cambios"
        cancelTo={`/clientes/${client.id}`}
        save={(input) => api.updateClient(client.id, { ...input, version: client.version })}
        onSaved={onSaved}
        onReload={() => void reload()}
      />
    </>
  );
}
