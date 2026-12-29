import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NotFoundPage } from '../layout/MessagePages';
import { BackLink } from '../shared/BackLink';
import { LoadError, Loading } from '../shared/Feedback';
import { DOCUMENT_LABEL } from '../shared/labels';
import { PageHeader } from '../shared/PageHeader';
import { useRouteId } from '../shared/routeId';
import { DeleteClientDialog } from './DeleteClientDialog';

export function ClientLayout() {
  const id = useRouteId();
  return id === null ? <NotFoundPage /> : <ClientFile key={id} id={id} />;
}

function ClientFile({ id }: { id: number }) {
  const { data: client, error, refetch } = useQuery(queries.client(id));

  if (hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  if (client) return <ClientContent client={client} />;
  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  return <Loading label="Cargando cliente" rows={6} />;
}

function ClientContent({ client }: { client: Client }) {
  const { canManage, canDelete } = useCurrentUser();
  const { pathname } = useLocation();
  const [deleting, setDeleting] = useState(false);

  const base = `/clientes/${client.id}`;
  const tabs = [
    { path: base, label: 'Datos' },
    ...(canManage ? [{ path: `${base}/solicitudes`, label: 'Solicitudes' }] : []),
    { path: `${base}/prestamos`, label: 'Préstamos' },
  ];
  const current = tabs.find((tab) => tab.path === pathname.replace(/\/$/, ''));

  return (
    <Stack spacing={2.5}>
      <BackLink to="/clientes">Clientes</BackLink>
      <PageHeader
        title={`${client.firstName} ${client.lastName}`}
        documentTitle="Ficha de cliente"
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
        <Typography color="textSecondary">
          {DOCUMENT_LABEL[client.documentType]} {client.documentNumber}
        </Typography>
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
      <Box role="tabpanel" id="panel-cliente" aria-labelledby={current && `pestana-${current.label}`}>
        <Outlet context={client} />
      </Box>
      {deleting && <DeleteClientDialog client={client} onClose={() => setDeleting(false)} />}
    </Stack>
  );
}
