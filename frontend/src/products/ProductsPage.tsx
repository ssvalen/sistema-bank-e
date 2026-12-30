import Add from '@mui/icons-material/Add';
import LayersOutlined from '@mui/icons-material/LayersOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { CatalogProduct } from '../api/types';
import { useCurrentUser } from '../auth/user';
import type { ClientListContext } from '../clients/clientList';
import { NoPermission } from '../layout/MessagePages';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatMoney, formatRange, formatRate } from '../shared/format';
import { DenseButton, FilterGroup, ListTools, UpdatingBar } from '../shared/ListTools';
import { PageHeader } from '../shared/PageHeader';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { ProductStatusChip } from '../shared/StatusChip';
import { ProductPanel } from './ProductPanel';
import { ToggleProductDialog } from './ToggleProductDialog';

export function ProductsPage() {
  const { canSupervise } = useCurrentUser();
  return canSupervise ? <Products /> : <NoPermission page />;
}

type Filter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Desactivados' },
];

const matches = (filter: Filter) => (product: CatalogProduct) =>
  filter === 'ALL' || product.active === (filter === 'ACTIVE');

type Open = { action: 'create' } | { action: 'edit' | 'toggle'; product: CatalogProduct };

/** Modelos con los que se registran las solicitudes. */
function Products() {
  const { dense } = useOutletContext<ClientListContext>();
  const { data, error, isFetching, refetch } = useQuery(queries.catalog());
  const [filter, setFilter] = useState<Filter>('ALL');
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);
  const rows = data?.filter(matches(filter)) ?? [];

  const actions = (product: CatalogProduct) => (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.75, '& > *': { flex: { xs: 1, md: 'none' } } }}>
      <Button
        variant="outlined"
        size="small"
        aria-label={`Editar ${product.name}`}
        onClick={() => setOpen({ action: 'edit', product })}
      >
        Editar
      </Button>
      <Button
        variant="outlined"
        size="small"
        aria-label={`${product.active ? 'Desactivar' : 'Reactivar'} ${product.name}`}
        onClick={() => setOpen({ action: 'toggle', product })}
        sx={{ minWidth: 96 }}
      >
        {product.active ? 'Desactivar' : 'Reactivar'}
      </Button>
    </Box>
  );

  return (
    <>
      <PageHeader
        title="Modelos de préstamo"
        actions={
          <Button variant="contained" startIcon={<Add />} onClick={() => setOpen({ action: 'create' })}>
            Nuevo modelo
          </Button>
        }
      >
        <span>Los cambios se aplican solo a solicitudes nuevas</span>
      </PageHeader>
      <Panel label="Listado de modelos">
        <ListTools>
          {data && (
            <FilterGroup
              label="Estado de los modelos"
              value={filter}
              options={FILTERS.map(({ value, label }) => ({ value, label, count: data.filter(matches(value)).length }))}
              onChange={setFilter}
            />
          )}
          <DenseButton />
        </ListTools>
        <UpdatingBar active={isFetching && data !== undefined} label="Actualizando modelos" />
        {error ? (
          <Box sx={{ p: 2 }}>
            <LoadError error={error} onRetry={() => void refetch()} />
          </Box>
        ) : !data ? (
          <Loading label="Cargando modelos" />
        ) : data.length === 0 ? (
          <Empty icon={LayersOutlined} title="Todavía no hay modelos de préstamo">
            Sin un modelo activo no se pueden registrar solicitudes.
          </Empty>
        ) : rows.length === 0 ? (
          <Empty
            icon={LayersOutlined}
            title={filter === 'ACTIVE' ? 'No hay modelos activos' : 'No hay modelos desactivados'}
          >
            {filter === 'ACTIVE' ? 'Sin un modelo activo no se pueden registrar solicitudes.' : undefined}
          </Empty>
        ) : (
          <ResponsiveTable
            label="Modelos"
            columns={columns(actions)}
            rows={rows}
            rowKey={({ id }) => id}
            dense={dense}
            initialSort={{ header: 'Nombre', direction: 'asc' }}
            summary={(product) => <ProductSummary product={product}>{actions(product)}</ProductSummary>}
          />
        )}
      </Panel>
      {open?.action === 'create' && <ProductPanel onClose={close} />}
      {open?.action === 'edit' && <ProductPanel product={open.product} onClose={close} />}
      {open?.action === 'toggle' && <ToggleProductDialog product={open.product} onClose={close} />}
    </>
  );
}

function ProductSummary({ product, children }: { product: CatalogProduct; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gap: 0.5, overflowWrap: 'anywhere' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5 }}>
        <b>{product.name}</b>
        <ProductStatusChip active={product.active} />
      </Box>
      <span>{formatRate(product.annualRate)} anual</span>
      <Box sx={{ mb: 0.75, color: 'text.secondary' }}>
        {formatRange(product.minAmount, product.maxAmount)}, de {product.minTerm} a {product.maxTerm} meses
      </Box>
      {children}
    </Box>
  );
}

const columns = (actions: Column<CatalogProduct>['render']): Column<CatalogProduct>[] => [
  {
    header: 'Nombre',
    sortBy: ({ name }) => name,
    render: ({ name }) => <Box sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{name}</Box>,
  },
  { header: 'Estado', render: ({ active }) => <ProductStatusChip active={active} /> },
  {
    header: 'Tasa anual',
    numeric: true,
    sortBy: ({ annualRate }) => annualRate,
    render: ({ annualRate }) => formatRate(annualRate),
  },
  {
    header: 'Monto mínimo',
    numeric: true,
    sortBy: ({ minAmount }) => minAmount,
    render: ({ minAmount }) => formatMoney(minAmount),
  },
  {
    header: 'Monto máximo',
    numeric: true,
    sortBy: ({ maxAmount }) => maxAmount,
    render: ({ maxAmount }) => formatMoney(maxAmount),
  },
  { header: 'Plazo en meses', numeric: true, render: ({ minTerm, maxTerm }) => `${minTerm} a ${maxTerm}` },
  { header: 'Acciones', hideHeader: true, numeric: true, render: actions },
];
