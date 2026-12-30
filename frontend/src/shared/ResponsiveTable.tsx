import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import { useTheme } from '@mui/material/styles';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, TOP_BAR_HEIGHT } from '../theme';

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  numeric?: boolean;
  /** Valor con el que se ordena. Sin él, la columna no se puede ordenar. */
  sortBy?: (row: T) => string | number;
}

export interface Sort {
  header: string;
  direction: 'asc' | 'desc';
}

interface ResponsiveTableProps<T> {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => number;
  overdue?: (row: T) => boolean;
  dense?: boolean;
  initialSort?: Sort;
  /** Contenido de cada fila en pantallas angostas. Sin él se listan todas las columnas. */
  summary?: (row: T) => ReactNode;
  /** En pantallas angostas reparte los datos en tres columnas. */
  compact?: boolean;
}

const PLAIN_LIST = {
  m: 0,
  display: 'grid',
  gap: 0.75,
  '& > div': { display: 'flex', justifyContent: 'space-between', gap: 2 },
  '& dt': { flexShrink: 0 },
  '& dd': { textAlign: 'right' },
};

const COMPACT_LIST = {
  m: 0,
  display: 'grid',
  columnGap: 1,
  rowGap: 1,
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  '& dt': { fontSize: '0.75rem' },
};

/** Tabla en escritorio y lista en pantallas angostas. */
export function ResponsiveTable<T>(props: ResponsiveTableProps<T>) {
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  return narrow ? <RowList {...props} /> : <DataTable {...props} />;
}

function RowList<T>({ label, columns, rows, rowKey, overdue, summary, compact = false }: ResponsiveTableProps<T>) {
  return (
    <Box component="ul" aria-label={label} sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {rows.map((row) => (
        <Box
          key={rowKey(row)}
          component="li"
          sx={{
            px: 2,
            py: 1.5,
            borderBottom: 1,
            borderColor: 'divider',
            bgcolor: overdue?.(row) ? color.red50 : undefined,
            '&:last-of-type': { borderBottom: 0 },
            '& a': { display: 'inline-block', py: 0.25 },
          }}
        >
          {summary ? (
            summary(row)
          ) : (
            <Box component="dl" sx={compact ? COMPACT_LIST : PLAIN_LIST}>
              {columns.map((column) => (
                <Box key={column.header}>
                  <Box component="dt" sx={{ color: 'text.secondary' }}>
                    {column.header}
                  </Box>
                  <Box component="dd" sx={{ m: 0, overflowWrap: 'anywhere', minWidth: 0 }}>
                    {column.render(row)}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );
}

function DataTable<T>({ label, columns, rows, rowKey, overdue, dense = false, initialSort }: ResponsiveTableProps<T>) {
  const [sort, setSort] = useState(initialSort);
  const { container, overflows } = useOverflow();
  const sorted = sortRows(rows, columns, sort);

  return (
    <Box
      ref={container}
      sx={overflows ? SCROLLING : undefined}
      {...(overflows && { role: 'region', 'aria-label': `${label}, con desplazamiento`, tabIndex: 0 })}
    >
      <Table size="small" aria-label={label} sx={{ borderCollapse: 'separate' }}>
        <TableHead>
          <TableRow>
            {columns.map(({ header, numeric, sortBy }) => {
              const active = sort?.header === header;
              return (
                <TableCell
                  key={header}
                  align={numeric ? 'right' : 'left'}
                  sortDirection={active ? sort.direction : false}
                  sx={{ position: 'sticky', top: overflows ? 0 : TOP_BAR_HEIGHT, zIndex: 2 }}
                >
                  {sortBy ? (
                    <TableSortLabel
                      active={active}
                      direction={active ? sort.direction : 'asc'}
                      onClick={() =>
                        setSort({ header, direction: active && sort.direction === 'asc' ? 'desc' : 'asc' })
                      }
                      sx={{ flexDirection: 'row', '& .MuiTableSortLabel-icon': { opacity: active ? 1 : 0.45 } }}
                    >
                      {header}
                    </TableSortLabel>
                  ) : (
                    header
                  )}
                </TableCell>
              );
            })}
          </TableRow>
        </TableHead>
        <TableBody sx={{ '& tr:last-of-type > td': { borderBottom: 0 } }}>
          {sorted.map((row) => (
            <TableRow
              key={rowKey(row)}
              hover
              sx={overdue?.(row) ? { bgcolor: color.red50, '&&:hover': { bgcolor: color.red100 } } : undefined}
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
