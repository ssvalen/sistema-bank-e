import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NotFoundPage } from '../layout/MessagePages';
import { LoadError, Loading } from '../shared/Feedback';
import { DOCUMENT_LABEL } from '../shared/labels';
import { PageHeader } from '../shared/PageHeader';
import { Panel } from '../shared/Panel';
import { useRouteId } from '../shared/routeId';
import { StatusChip } from '../shared/StatusChip';
import { Trail } from '../shared/Trail';
import { DeleteClientDialog } from './DeleteClientDialog';

const PARENTS = [{ label: 'Clientes', to: '/clientes' }];

export function ClientLayout() {
  const id = useRouteId();
  return id === null ? <NotFoundPage /> : <ClientFile key={id} id={id} />;
}

function ClientFile({ id }: { id: number }) {
  const { data: client, error, refetch } = useQuery(queries.client(id));

  if (hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  if (client) return <ClientContent client={client} />;
  return (
    <>
      <Trail parents={PARENTS} current="Cliente" />
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Panel>
          <Loading label="Cargando cliente" rows={6} />
        </Panel>
      )}
    </>
  );
}

/** Encabezado, acciones y pestañas de la ficha de un cliente. */
function ClientContent({ client }: { client: Client }) {
  const { canManage, canDelete } = useCurrentUser();
  const { pathname } = useLocation();
  const { data: loans } = useQuery(queries.clientLoans(client.id));
  const [deleting, setDeleting] = useState(false);

  const base = `/clientes/${client.id}`;
  const tabs = [
    { path: base, label: 'Datos' },
    ...(canManage ? [{ path: `${base}/solicitudes`, label: 'Solicitudes' }] : []),
    { path: `${base}/prestamos`, label: 'Préstamos' },
  ];
  const current = tabs.find((tab) => tab.path === pathname.replace(/\/$/, ''));

  return (
    <>
      <PageHeader
        title={`${client.firstName} ${client.lastName}`}
        documentTitle="Ficha de cliente"
        parents={PARENTS}
        actions={
          (canManage || canDelete) && (
            <>
              {canManage && (
                <Button component={Link} to={`${base}/editar`} variant="outlined" startIcon={<EditOutlined />}>
                  Editar
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<DeleteOutlined />}
                  onClick={() => setDeleting(true)}
                >
                  Eliminar
                </Button>
              )}
            </>
          )
        }
      >
        <b>
          {DOCUMENT_LABEL[client.documentType]} {client.documentNumber}
        </b>
        {loans?.some((loan) => loan.paymentCondition === 'OVERDUE') && (
          <StatusChip tone="overdue" icon={WarningAmberOutlined} label="Con préstamo en atraso" />
        )}
      </PageHeader>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={current?.path ?? false} aria-label="Secciones del cliente">
          {tabs.map((tab) => (
            <Tab
              key={tab.path}
              id={`pestana-${tab.label}`}
              aria-controls="panel-cliente"
              component={Link}
              to={tab.path}
              value={tab.path}
              label={tab.label}
            />
          ))}
        </Tabs>
      </Box>
      <Box
        role="tabpanel"
        id="panel-cliente"
        aria-labelledby={current && `pestana-${current.label}`}
        sx={{ minWidth: 0 }}
      >
        <Outlet context={client} />
      </Box>
      {deleting && <DeleteClientDialog client={client} onClose={() => setDeleting(false)} />}
    </>
  );
}
