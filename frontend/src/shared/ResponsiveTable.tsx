import ArrowDownward from '@mui/icons-material/ArrowDownward';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import Box from '@mui/material/Box';
import type { SvgIconProps } from '@mui/material/SvgIcon';
import type { SxProps, Theme } from '@mui/material/styles';
import { useTheme } from '@mui/material/styles';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableFooter from '@mui/material/TableFooter';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, TOP_BAR_HEIGHT } from '../theme';
import { Pagination } from './Pagination';
import { visuallyHidden } from './visuallyHidden';

export interface Column<T> {
  header: string;
  /** Oculta el título de la columna a la vista. */
  hideHeader?: boolean;
  render: (row: T) => ReactNode;
  numeric?: boolean;
  /** Valor con el que se ordena. Sin él, la columna no se puede ordenar. */
  sortBy?: (row: T) => string | number;
  /** El servidor ordena por esta columna. Requiere `onSort` en la tabla. */
  sortable?: boolean;
  /** Celda del pie. Los importes llegan sumados del servidor. */
  total?: ReactNode;
}

export interface Sort {
  header: string;
  direction: 'asc' | 'desc';
}

const SortArrow = (props: SvgIconProps) => <ArrowDownward {...props} sx={{ fontSize: '14px !important' }} />;
const SortNone = (props: SvgIconProps) => (
  <UnfoldMore {...props} sx={{ fontSize: '14px !important', opacity: '1 !important', color: color.gray500 }} />
);

interface ResponsiveTableProps<T> {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => number;
  /** Contenido de cada fila en pantallas angostas. */
  summary: (row: T) => ReactNode;
  /** Resalta una fila vencida o la que está en curso. */
  tone?: (row: T) => 'overdue' | 'current' | undefined;
  /** Totales al final de la lista en pantallas angostas. */
  listTotals?: ReactNode;
  dense?: boolean;
  initialSort?: Sort;
  /** Orden que aplica el servidor. Las filas llegan ya ordenadas. */
  sort?: Sort;
  onSort?: (sort: Sort) => void;
  /** Divide las filas en páginas de este tamaño. */
  pageSize?: number;
}

const TONE: Record<'overdue' | 'current' | 'none', SxProps<Theme>> = {
  none: {},
  overdue: { bgcolor: color.red50, '&&:hover': { bgcolor: color.red100 } },
  current: {
    bgcolor: color.sky100,
    '&&:hover': { bgcolor: color.sky100 },
    '& > td': { borderBlock: `1px solid ${color.indigo700}` },
  },
};

/** Tabla en escritorio y lista en pantallas angostas, con el mismo orden y las mismas páginas. */
export function ResponsiveTable<T>({ initialSort, pageSize, sort: given, onSort, ...props }: ResponsiveTableProps<T>) {
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  const [own, setOwn] = useState(initialSort);
  const sort = onSort ? given : own;
  const [page, setPage] = useState(0);
  const { columns, rows } = props;
  const size = pageSize ?? rows.length;
  // Las filas pueden disminuir mientras se mira la última página.
  const current = Math.min(page, Math.max(Math.ceil(rows.length / size) - 1, 0));
  const visible = sortRows(rows, columns, sort).slice(current * size, (current + 1) * size);

  return (
    <>
      {narrow ? (
        <>
          <RowList {...props} rows={visible} />
          {props.listTotals && (
            <Box
              role="group"
              aria-label="Totales"
              sx={{ px: 2, py: 1, borderTop: `1px solid ${color.gray400}`, bgcolor: color.gray50 }}
            >
              <b>Totales</b>
              {props.listTotals}
            </Box>
          )}
        </>
      ) : (
        <DataTable
          {...props}
          rows={visible}
          sort={sort}
          onSort={(next) => {
            if (onSort) return onSort(next);
            setOwn(next);
            setPage(0);
          }}
        />
      )}
      {pageSize !== undefined && rows.length > pageSize && (
        <Pagination page={current} size={pageSize} total={rows.length} onChange={(next) => setPage(next.page)} />
      )}
    </>
  );
}

function RowList<T>({ label, rows, rowKey, tone, summary }: ResponsiveTableProps<T>) {
  return (
    <Box component="ul" aria-label={label} sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {rows.map((row) => {
        const rowTone = tone?.(row);
        return (
          <Box
            key={rowKey(row)}
            component="li"
            sx={{
              px: 2,
              py: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
              bgcolor: rowTone && (rowTone === 'overdue' ? color.red50 : color.sky100),
              boxShadow: rowTone === 'current' ? `inset 0 1px ${color.indigo700}, inset 0 -1px ${color.indigo700}` : undefined,
              '&:last-of-type': { borderBottom: 0 },
              '& a:not(.MuiButton-root)': { display: 'inline-block', py: 0.25 },
            }}
          >
            {summary(row)}
          </Box>
        );
      })}
    </Box>
  );
}

interface DataTableProps<T> extends ResponsiveTableProps<T> {
  sort?: Sort;
  onSort: (sort: Sort) => void;
}

function DataTable<T>({ label, columns, rows, rowKey, tone, dense = false, sort, onSort }: DataTableProps<T>) {
  const { container, overflows } = useOverflow();
  const totals = columns.some(({ total }) => total !== undefined);

  return (
    <Box
      ref={container}
      sx={overflows ? SCROLLING : undefined}
      {...(overflows && { role: 'region', 'aria-label': `${label}, con desplazamiento`, tabIndex: 0 })}
    >
      <Table size="small" aria-label={label} sx={{ borderCollapse: 'separate' }}>
        <TableHead>
          <TableRow>
            {columns.map(({ header, numeric, sortBy, sortable, hideHeader }) => {
              const active = sort?.header === header;
              const direction = active ? sort.direction : 'asc';
              return (
                <TableCell
                  key={header}
                  align={numeric ? 'right' : 'left'}
                  sortDirection={active && direction}
                  sx={{ position: 'sticky', top: overflows ? 0 : TOP_BAR_HEIGHT, zIndex: 2 }}
                >
                  {sortBy || sortable ? (
                    <TableSortLabel
                      active={active}
                      direction={direction}
                      IconComponent={active ? SortArrow : SortNone}
                      onClick={() => onSort({ header, direction: active && direction === 'asc' ? 'desc' : 'asc' })}
                      sx={{ flexDirection: 'row', '& .MuiTableSortLabel-icon': { mx: 0.25 } }}
                    >
                      {header}
                    </TableSortLabel>
                  ) : (
                    <Box component="span" sx={hideHeader ? visuallyHidden : undefined}>
                      {header}
                    </Box>
                  )}
                </TableCell>
              );
            })}
          </TableRow>
        </TableHead>
        <TableBody sx={{ '& tr:last-of-type > td': { borderBottom: 0 } }}>
          {rows.map((row) => (
            <TableRow
              key={rowKey(row)}
              hover
              sx={TONE[tone?.(row) ?? 'none']}
            >
              {columns.map(({ header, numeric, render }) => (
                <TableCell
                  key={header}
                  align={numeric ? 'right' : 'left'}
                  sx={{ whiteSpace: numeric ? 'nowrap' : undefined, py: dense ? '4px' : undefined }}
                >
                  {render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {totals && (
          <TableFooter>
            <TableRow>
              {columns.map(({ header, numeric, total }) => (
                <TableCell key={header} align={numeric ? 'right' : 'left'} sx={{ whiteSpace: 'nowrap' }}>
                  {total}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </Box>
  );
}

const SCROLLING: SxProps<Theme> = {
  overflow: 'auto',
  maxHeight: '75vh',
  '& :is(th, td):first-of-type': {
    position: 'sticky',
    left: 0,
    zIndex: 1,
    borderRight: `1px solid ${color.gray300}`,
  },
  '& td:first-of-type': { bgcolor: 'background.paper' },
  '& th:first-of-type': { zIndex: 3 },
};

// Un contenedor con desplazamiento impide que el encabezado quede fijo en la página: solo se usa si la tabla no cabe.
function useOverflow() {
  const container = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    const element = container.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setOverflows(element.scrollWidth > element.clientWidth + 1));
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return { container, overflows };
}

function sortRows<T>(rows: T[], columns: Column<T>[], sort: Sort | undefined): T[] {
  const value = columns.find(({ header }) => header === sort?.header)?.sortBy;
  if (!value) return rows;
  const order = sort?.direction === 'desc' ? -1 : 1;
  return [...rows].sort((left, right) => {
    const [a, b] = [value(left), value(right)];
    return order * (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'es'));
  });
}
