import Add from '@mui/icons-material/Add';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { Application, ApplicationStatus, Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NoPermission } from '../layout/MessagePages';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatInstantDay, formatMoney, formatMonths } from '../shared/format';
import { FilterGroup, ListTools } from '../shared/ListTools';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { ApplicationStatusChip } from '../shared/StatusChip';
import { ApplicationFormPanel } from './ApplicationFormPanel';
import { ApplicationLink, Assignee } from './Assignee';

export function ApplicationsTab() {
  const { canManage } = useCurrentUser();
  const client = useOutletContext<Client>();
  return canManage ? <Applications client={client} /> : <NoPermission />;
}

type Filter = ApplicationStatus | 'ALL';

const FILTERS: { value: Filter; label: string; empty: string }[] = [
  { value: 'ALL', label: 'Todas', empty: 'Este cliente no tiene solicitudes' },
  { value: 'IN_PROCESS', label: 'En proceso', empty: 'No hay solicitudes en proceso' },
  { value: 'APPROVED', label: 'Aprobadas', empty: 'No hay solicitudes aprobadas' },
  { value: 'REJECTED', label: 'Rechazadas', empty: 'No hay solicitudes rechazadas' },
];

const matches = (filter: Filter) => (application: Application) => filter === 'ALL' || application.status === filter;

const COLUMNS: Column<Application>[] = [
  { header: 'Solicitud', sortBy: ({ id }) => id, render: ({ id }) => <ApplicationLink id={id} /> },
  { header: 'Estado', render: ({ status }) => <ApplicationStatusChip status={status} /> },
  {
    header: 'Monto solicitado',
    numeric: true,
    sortBy: ({ requestedAmount }) => requestedAmount,
    render: ({ requestedAmount }) => <b>{formatMoney(requestedAmount)}</b>,
  },
  {
    header: 'Plazo',
    numeric: true,
    sortBy: ({ requestedTerm }) => requestedTerm,
    render: ({ requestedTerm }) => formatMonths(requestedTerm),
  },
  {
    header: 'Modelo y destino',
    render: ({ productName, purpose }) => (
      <Box sx={{ overflowWrap: 'anywhere' }}>
        {productName}
        <Box sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>{purpose}</Box>
      </Box>
    ),
  },
  {
    header: 'Registrada',
    sortBy: ({ createdAt }) => createdAt,
    render: ({ createdAt }) => formatInstantDay(createdAt),
  },
  { header: 'Responsable', render: (application) => <Assignee application={application} /> },
];

function ApplicationSummary({ application }: { application: Application }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 0.5,
        overflowWrap: 'anywhere',
        '& > div': { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 },
      }}
    >
      <div>
        <ApplicationLink id={application.id}>Solicitud {application.id}</ApplicationLink>
        <ApplicationStatusChip status={application.status} />
      </div>
      <div>
        <b>{formatMoney(application.requestedAmount)}</b>
        <span>{formatMonths(application.requestedTerm)}</span>
      </div>
      <span>
        {application.productName}, {application.purpose}
      </span>
      <Box sx={{ color: 'text.secondary' }}>
        <span>{formatInstantDay(application.createdAt)}</span>
        <Assignee application={application} />
      </Box>
    </Box>
  );
}

/** Solicitudes de un cliente. Se deciden desde su detalle. */
function Applications({ client }: { client: Client }) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [creating, setCreating] = useState(false);
  const { data, error, refetch } = useQuery(queries.clientApplications(client.id));
  const rows = data?.filter(matches(filter)) ?? [];

  function finish(next: Filter) {
    setCreating(false);
    setFilter(next);
  }

  return (
    <>
      <Panel label="Solicitudes del cliente">
        <ListTools>
          {data && (
            <FilterGroup
              label="Estado de las solicitudes"
              value={filter}
              options={FILTERS.map(({ value, label }) => ({ value, label, count: data.filter(matches(value)).length }))}
              onChange={setFilter}
            />
          )}
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setCreating(true)}
            sx={{ ml: { md: 'auto' } }}
          >
            Nueva solicitud
          </Button>
        </ListTools>
        {error ? (
          <Box sx={{ p: 2 }}>
            <LoadError error={error} onRetry={() => void refetch()} />
          </Box>
        ) : !data ? (
          <Loading label="Cargando solicitudes" />
        ) : rows.length === 0 ? (
          <Empty title={FILTERS.find(({ value }) => value === filter)!.empty}>
            {data.length === 0 ? 'Registre una para evaluar un préstamo.' : 'Cambie el filtro para ver las demás.'}
          </Empty>
        ) : (
          <ResponsiveTable
            label="Solicitudes"
            columns={COLUMNS}
            rows={rows}
            rowKey={({ id }) => id}
            initialSort={{ header: 'Registrada', direction: 'desc' }}
            summary={(application) => <ApplicationSummary application={application} />}
          />
        )}
      </Panel>
      {creating && (
        <ApplicationFormPanel
          client={client}
          onClose={() => setCreating(false)}
          onCreated={() => finish('ALL')}
          onShowOpen={() => finish('IN_PROCESS')}
        />
      )}
    </>
  );
}
