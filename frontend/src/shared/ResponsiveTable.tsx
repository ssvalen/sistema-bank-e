import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import { useTheme, type Theme } from '@mui/material/styles';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { ReactNode } from 'react';

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
  numeric?: boolean;
}

interface ResponsiveTableProps<T> {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => number;
  highlighted?: (row: T) => boolean;
  /** En pantallas angostas reparte los datos en tres columnas. */
  compact?: boolean;
}

const highlight = (theme: Theme) => ({ backgroundColor: theme.palette.warningSoft });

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
  fontSize: '0.875rem',
  '& dt': { fontSize: '0.75rem' },
};

/** Tabla en escritorio y lista de fichas en pantallas angostas. */
export function ResponsiveTable<T>({ label, columns, rows, rowKey, highlighted, compact = false }: ResponsiveTableProps<T>) {
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));

  if (narrow) {
    return (
      <Stack component="ul" aria-label={label} spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {rows.map((row) => (
          <Paper
            key={rowKey(row)}
            component="li"
            variant="outlined"
            sx={[{ p: 2 }, highlighted?.(row) ? highlight : null]}
          >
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
          </Paper>
        ))}
      </Stack>
    );
  }

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small" aria-label={label}>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell key={column.header} align={column.numeric ? 'right' : 'left'}>
                {column.header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={rowKey(row)} hover sx={highlighted?.(row) ? highlight : undefined}>
              {columns.map((column) => (
                <TableCell key={column.header} align={column.numeric ? 'right' : 'left'}>
                  {column.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
