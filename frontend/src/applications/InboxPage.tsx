import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router';
import type { InboxSearch } from '../api/endpoints';
import { queries } from '../api/queries';
import type { InboxAssignment, InboxItem, InboxPage as InboxData } from '../api/types';
import { useCurrentUser } from '../auth/user';
import type { ClientListContext } from '../clients/clientList';
import { NoPermission } from '../layout/MessagePages';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatAge, formatInstantDay, formatMoney, formatMonths } from '../shared/format';
import { DenseButton, FilterGroup, ListTools, UpdatingBar } from '../shared/ListTools';
import { PageHeader } from '../shared/PageHeader';
import { Pagination } from '../shared/Pagination';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { VerificationChip } from '../shared/StatusChip';
import { ApplicationLink, Assignee } from './Assignee';
import { AssignPanel } from './AssignPanel';
import { fromSort, PAGE_SIZES, readSearch, SORT_HEADER, toSort, writeSearch } from './inboxSearch';
import { TakeAlert } from './TakeAlert';
import { useTake } from './useTake';

interface InboxFilter {
  value: InboxAssignment;
  label: string;
  count: keyof InboxData['counts'];
}

const ALL: InboxFilter = { value: 'ALL', label: 'Todas', count: 'all' };
const FREE: InboxFilter = { value: 'UNASSIGNED', label: 'Sin asignar', count: 'unassigned' };

// Al oficial le llegan las suyas y las que no tienen responsable. A quien supervisa, todas.
const OFFICER: { help: string; empty: { title: string; text: string }; filters: InboxFilter[] } = {
  help: 'Sus solicitudes y las que no tienen responsable. Tome una para trabajarla.',
  empty: {
    title: 'No tiene solicitudes pendientes',
    text: 'Aquí aparecen las que usted tiene asignadas y las que no tienen responsable.',
  },
  filters: [ALL, FREE, { value: 'MINE', label: 'Asignadas a mí', count: 'mine' }],
};
const SUPERVISOR: typeof OFFICER = {
  help: 'Asigne o tome las que no tienen responsable y reasigne las demás. Solo decide quien la tiene asignada.',
  empty: {
    title: 'No hay solicitudes en proceso',
    text: 'Las solicitudes nuevas aparecen aquí hasta que alguien las aprueba o rechaza.',
  },
  filters: [ALL, FREE, { value: 'ASSIGNED', label: 'Asignadas', count: 'assigned' }],
};

export function InboxPage() {
  const { canManage } = useCurrentUser();
  return canManage ? <Inbox /> : <NoPermission page />;
}

/** Solicitudes en proceso, filtradas, ordenadas y divididas en páginas por el servidor. */
function Inbox() {
  const { canSupervise } = useCurrentUser();
  const { help, empty, filters } = canSupervise ? SUPERVISOR : OFFICER;
  const { dense } = useOutletContext<ClientListContext>();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = readSearch(
    params,
    filters.map(({ value }) => value),
  );
  const { data, error, isFetching, refetch } = useQuery(queries.inbox(search));
  const { take, takingId, problem } = useTake(({ id }) => void navigate(`/solicitudes/${id}`, { state: { taken: true } }));
  const [assigning, setAssigning] = useState<InboxItem | null>(null);
  const [changedId, setChangedId] = useState<number | null>(null);

  const change = (next: Partial<InboxSearch>) =>
    setParams(writeSearch({ ...search, page: 0, ...next }), { replace: true });

  const actions = (item: InboxItem) => (
    <Actions item={item} takingId={takingId} onTake={() => take(item)} onAssign={() => setAssigning(item)} />
  );

  return (
    <>
      <PageHeader title="Solicitudes en proceso">
        <span>{help}</span>
      </PageHeader>
      <TakeAlert problem={problem} inInbox />
      <Panel label="Buzón de solicitudes">
        <ListTools>
          {data && (
            <>
              <FilterGroup
                label="Responsable"
                value={search.assignment}
                options={filters.map(({ value, label, count }) => ({ value, label, count: data.counts[count] }))}
                onChange={(assignment) => change({ assignment })}
              />
              <ProductFilter
                products={data.products}
                value={search.productId}
                onChange={(productId) => change({ productId })}
              />
            </>
          )}
          <DenseButton />
        </ListTools>
        <UpdatingBar active={isFetching && data !== undefined} label="Actualizando solicitudes" />
        {error ? (
          <Box sx={{ p: 2 }}>
            <LoadError error={error} onRetry={() => void refetch()} />
          </Box>
        ) : !data ? (
          <Loading label="Cargando solicitudes" rows={8} />
        ) : data.items.length > 0 ? (
          <ResponsiveTable
            label="Solicitudes"
            columns={columns(actions)}
            rows={data.items}
            rowKey={({ id }) => id}
            dense={dense}
            tone={({ id }) => (id === changedId ? 'current' : undefined)}
            sort={toSort(search)}
            onSort={(sort) => change(fromSort(sort))}
            summary={(item) => <InboxSummary item={item} actions={actions(item)} />}
          />
        ) : data.total > 0 ? (
          <Empty
            title="No hay más solicitudes en esta página"
            action={
              <Button variant="outlined" onClick={() => change({ page: 0 })}>
                Ir a la primera página
              </Button>
            }
          />
        ) : search.assignment !== 'ALL' || search.productId !== undefined ? (
          <Empty
            title="No hay solicitudes con estos filtros"
            action={
              <Button variant="outlined" onClick={() => change({ assignment: 'ALL', productId: undefined })}>
                Quitar filtros
              </Button>
            }
          />
        ) : (
          <Empty
            title={empty.title}
            action={
              <Button component={Link} to="/clientes" variant="outlined">
                Ir a clientes
              </Button>
            }
          >
            {empty.text}
          </Empty>
        )}
        {!error && data && data.total > 0 && (
          <Pagination page={search.page} size={search.size} total={data.total} sizes={PAGE_SIZES} onChange={change} />
        )}
      </Panel>
      {assigning && (
        <AssignPanel
          application={assigning}
          clientName={assigning.clientName}
          onClose={() => setAssigning(null)}
          onAssigned={() => setChangedId(assigning.id)}
        />
      )}
    </>
  );
}

interface ProductFilterProps {
  products: InboxData['products'];
  value: number | undefined;
  onChange: (productId: number | undefined) => void;
}

function ProductFilter({ products, value, onChange }: ProductFilterProps) {
  return (
    <TextField
      select
      label="Modelo"
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value ? Number(event.target.value) : undefined)}
      slotProps={{ select: { displayEmpty: true } }}
      sx={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 1,
        '& .MuiInputLabel-root': { mb: 0 },
        '& .MuiInputBase-root': { flex: 1, minWidth: { md: 180 }, maxWidth: { md: 260 }, minHeight: { md: 34 } },
        '& .MuiSelect-select': { py: '5px' },
      }}
    >
      <MenuItem value="">Todos</MenuItem>
      {products.map(({ id, name }) => (
        <MenuItem key={id} value={id}>
          {name}
        </MenuItem>
      ))}
      {value !== undefined && !products.some(({ id }) => id === value) && (
        <MenuItem value={value}>Modelo sin solicitudes</MenuItem>
      )}
    </TextField>
  );
}

const muted = { color: 'text.secondary', fontSize: '0.8125rem' };

const columns = (actions: (item: InboxItem) => ReactNode): Column<InboxItem>[] => [
  { header: SORT_HEADER.ID, sortable: true, render: ({ id }) => <ApplicationLink id={id} /> },
  {
    header: SORT_HEADER.CLIENT,
    sortable: true,
    render: ({ clientName, purpose, verified }) => (
      <Box sx={{ overflowWrap: 'anywhere' }}>
        <b>{clientName}</b>
        <Box sx={muted}>{purpose}</Box>
        {!verified && (
          <Box sx={{ mt: 0.5 }}>
            <VerificationChip verified={false} />
          </Box>
        )}
      </Box>
    ),
  },
  { header: SORT_HEADER.PRODUCT, sortable: true, render: ({ productName }) => productName },
  {
    header: SORT_HEADER.AMOUNT,
    sortable: true,
    numeric: true,
    render: ({ requestedAmount, requestedTerm }) => (
      <>
        <b>{formatMoney(requestedAmount)}</b>
        <Box sx={muted}>{formatMonths(requestedTerm)}</Box>
      </>
    ),
  },
  {
    header: SORT_HEADER.CREATED,
    sortable: true,
    render: ({ createdAt }) => (
      <Box sx={{ whiteSpace: 'nowrap' }}>
        {formatInstantDay(createdAt)}
        <Box sx={muted}>{formatAge(createdAt)}</Box>
      </Box>
    ),
  },
  { header: SORT_HEADER.ASSIGNEE, sortable: true, render: (item) => <Assignee application={item} /> },
  { header: 'Acciones', hideHeader: true, numeric: true, render: actions },
];

interface ActionsProps {
  item: InboxItem;
  takingId: number | undefined;
  onTake: () => void;
  onAssign: () => void;
}

function Actions({ item, takingId, onTake, onAssign }: ActionsProps) {
  const { canSupervise } = useCurrentUser();
  const { id } = item;
  const free = !item.assignedTo;
  const busy = takingId !== undefined;
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 0.75,
        '& > *': { flex: { xs: 1, md: 'none' } },
      }}
    >
      {!(free && canSupervise) && (
        <Button
          component={Link}
          to={`/solicitudes/${id}`}
          variant="outlined"
          size="small"
          aria-label={`Revisar solicitud ${id}`}
        >
          Revisar
        </Button>
      )}
      {canSupervise && (
        <Button
          variant="outlined"
          size="small"
          disabled={busy}
          onClick={onAssign}
          aria-label={`${free ? 'Asignar' : 'Reasignar'} solicitud ${id}`}
        >
          {free ? 'Asignar' : 'Reasignar'}
        </Button>
      )}
      {free && (
        <Button
          variant="contained"
          size="small"
          loading={takingId === id}
          disabled={busy}
          onClick={onTake}
          aria-label={`Tomar solicitud ${id}`}
        >
          Tomar
        </Button>
      )}
    </Box>
  );
}

function InboxSummary({ item, actions }: { item: InboxItem; actions: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 0.5,
        overflowWrap: 'anywhere',
        '& > div:not(:last-of-type)': { display: 'flex', justifyContent: 'space-between', gap: 1.5 },
      }}
    >
      <div>
        <ApplicationLink id={item.id}>{item.clientName}</ApplicationLink>
        <b>{formatMoney(item.requestedAmount)}</b>
      </div>
      <div>
        <span>
          {item.id}, {item.productName}
        </span>
        <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
          {formatMonths(item.requestedTerm)}
        </Box>
      </div>
      {!item.verified && (
        <div>
          <VerificationChip verified={false} />
        </div>
      )}
      <Box sx={{ color: 'text.secondary', mb: 0.75 }}>
        <Assignee application={item} />
        <span>{formatAge(item.createdAt)}</span>
      </Box>
      {actions}
    </Box>
  );
}
