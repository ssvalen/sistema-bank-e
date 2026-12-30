import Add from '@mui/icons-material/Add';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { DOCUMENT_LABEL } from '../shared/labels';
import { DenseButton, ListTools, UpdatingBar } from '../shared/ListTools';
import { PageHeader } from '../shared/PageHeader';
import { Pagination } from '../shared/Pagination';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { SearchField } from '../shared/SearchField';
import { useDelayed } from '../shared/useDelayed';
import type { ClientListContext } from './clientList';

const PAGE_SIZES = [20, 50, 100];

const identification = (client: Client) => `${DOCUMENT_LABEL[client.documentType]} ${client.documentNumber}`;

const COLUMNS: Column<Client>[] = [
  { header: 'Nombre', render: (client) => <ClientLink client={client} /> },
  { header: 'Identificación', render: (client) => <Box sx={{ whiteSpace: 'nowrap' }}>{identification(client)}</Box> },
  { header: 'Correo electrónico', render: (client) => client.email },
  { header: 'Teléfono', render: (client) => client.phone },
  { header: 'Dirección', render: (client) => client.address },
];

// El servidor ordena por apellido, por eso se muestra primero.
function ClientLink({ client }: { client: Client }) {
  return (
    <Link component={RouterLink} to={`/clientes/${client.id}`} sx={{ fontWeight: 600 }}>
      {client.lastName}, {client.firstName}
    </Link>
  );
}

function ClientSummary({ client }: { client: Client }) {
  return (
    <Box sx={{ display: 'grid', gap: 0.5, justifyItems: 'start', overflowWrap: 'anywhere' }}>
      <ClientLink client={client} />
      <span>{identification(client)}</span>
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {client.phone}
      </Box>
    </Box>
  );
}

/** Listado de clientes, con búsqueda y páginas del servidor. */
export function ClientListPage() {
  const { canManage } = useCurrentUser();
  const { search, setSearch, dense } = useOutletContext<ClientListContext>();
  const [text, setText] = useState(search.search);
  const settled = useDelayed(text.trim());
  const { data, error, isFetching, refetch } = useQuery(queries.clients(search));

  useEffect(() => {
    setSearch((current) => (current.search === settled ? current : { ...current, search: settled, page: 0 }));
  }, [settled, setSearch]);

  const newClient = canManage && (
    <Button component={RouterLink} to="/clientes/nuevo" variant="contained" startIcon={<Add />}>
      Nuevo cliente
    </Button>
  );

  return (
    <>
      <PageHeader title="Clientes" actions={newClient}>
        <span>Consulte los datos, las solicitudes y los préstamos de cada cliente</span>
      </PageHeader>
      <Panel label="Listado de clientes">
        <ListTools>
          <SearchField label="Buscar por nombre o identificación" value={text} onChange={setText} />
          <DenseButton />
        </ListTools>
        <UpdatingBar active={isFetching && data !== undefined} label="Actualizando clientes" />
        {error ? (
          <Box sx={{ p: 2 }}>
            <LoadError error={error} onRetry={() => void refetch()} />
          </Box>
        ) : !data ? (
          <Loading label="Cargando clientes" rows={8} />
        ) : data.items.length > 0 ? (
          <ResponsiveTable
            label="Clientes"
            columns={COLUMNS}
            rows={data.items}
            rowKey={(client) => client.id}
            dense={dense}
            summary={(client) => <ClientSummary client={client} />}
          />
        ) : data.total > 0 ? (
          <Empty
            title="No hay más clientes en esta página"
            action={
              <Button variant="outlined" onClick={() => setSearch((current) => ({ ...current, page: 0 }))}>
                Ir a la primera página
              </Button>
            }
          />
        ) : search.search ? (
          <Empty
            icon={SearchOutlined}
            title={`No hay clientes que coincidan con "${search.search}"`}
            action={
              <>
                <Button variant="outlined" onClick={() => setText('')}>
                  Borrar búsqueda
                </Button>
                {newClient}
              </>
            }
          >
            Revise la escritura o busque por número de identificación, sin espacios.
          </Empty>
        ) : (
          <Empty icon={PeopleOutlined} title="Todavía no hay clientes registrados">
            {canManage ? 'Registre el primer cliente para poder crear solicitudes de préstamo.' : undefined}
          </Empty>
        )}
        {!error && data && data.total > 0 && (
          <Pagination
            page={search.page}
            size={search.size}
            total={data.total}
            sizes={PAGE_SIZES}
            onChange={(next) => setSearch((current) => ({ ...current, ...next }))}
          />
        )}
      </Panel>
    </>
  );
}
