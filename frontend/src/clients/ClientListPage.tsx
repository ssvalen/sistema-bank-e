import Add from '@mui/icons-material/Add';
import Search from '@mui/icons-material/Search';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import LinearProgress from '@mui/material/LinearProgress';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TablePagination from '@mui/material/TablePagination';
import TextField from '@mui/material/TextField';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { DOCUMENT_LABEL } from '../shared/labels';
import { PageHeader } from '../shared/PageHeader';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import type { ClientListContext } from './clientList';

const SEARCH_DELAY_MS = 350;

const COLUMNS: Column<Client>[] = [
  {
    header: 'Nombre',
    render: (client) => (
      <Link component={RouterLink} to={`/clientes/${client.id}`} sx={{ fontWeight: 500 }}>
        {client.firstName} {client.lastName}
      </Link>
    ),
  },
  {
    header: 'Identificación',
    render: (client) => `${DOCUMENT_LABEL[client.documentType]} ${client.documentNumber}`,
  },
  { header: 'Correo electrónico', render: (client) => client.email },
  { header: 'Teléfono', render: (client) => client.phone },
  { header: 'Dirección', render: (client) => client.address },
];

export function ClientListPage() {
  const { canManage } = useCurrentUser();
  const { search, setSearch } = useOutletContext<ClientListContext>();
  const [text, setText] = useState(search.search);
  const { data, error, isFetching, refetch } = useQuery(queries.clients(search));

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = text.trim();
      setSearch((current) => (current.search === value ? current : { ...current, search: value, page: 0 }));
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text, setSearch]);

  const newClient = canManage && (
    <Button component={RouterLink} to="/clientes/nuevo" variant="contained" startIcon={<Add />}>
      Nuevo cliente
    </Button>
  );

  return (
    <Stack spacing={3}>
      <PageHeader title="Clientes" actions={newClient} />
      <TextField
        label="Buscar por nombre o identificación"
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        sx={{ maxWidth: 480 }}
        fullWidth
        slotProps={{
          htmlInput: { maxLength: 100, autoComplete: 'off' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          },
        }}
      />
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <Loading label="Cargando clientes" rows={8} />
      ) : (
        <Box>
          <Box sx={{ height: 4 }}>{isFetching && <LinearProgress aria-label="Actualizando clientes" />}</Box>
          {data.items.length > 0 ? (
            <ResponsiveTable label="Clientes" columns={COLUMNS} rows={data.items} rowKey={(client) => client.id} />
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
            <Empty title="No se encontraron clientes">
              Revise el nombre o el número de identificación que escribió.
            </Empty>
          ) : (
            <Empty title="Todavía no hay clientes registrados">
              {canManage ? 'Registre el primero con el botón Nuevo cliente.' : undefined}
            </Empty>
          )}
          {data.total > 0 && (
            <TablePagination
              component="div"
              sx={{
                '& .MuiTablePagination-selectLabel, & .MuiTablePagination-input': {
                  display: { xs: 'none', sm: 'inline-flex' },
                },
              }}
              count={data.total}
              page={search.page}
              rowsPerPage={search.size}
              rowsPerPageOptions={[10, 20, 50]}
              onPageChange={(_, page) => setSearch((current) => ({ ...current, page }))}
              onRowsPerPageChange={(event) =>
                setSearch((current) => ({ ...current, size: Number(event.target.value), page: 0 }))
              }
            />
          )}
        </Box>
      )}
    </Stack>
  );
}
