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
}

const highlight = (theme: Theme) => ({ backgroundColor: theme.palette.warningSoft });

/** Tabla en escritorio y lista de fichas en pantallas angostas. */
export function ResponsiveTable<T>({ label, columns, rows, rowKey, highlighted }: ResponsiveTableProps<T>) {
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
            <Stack component="dl" spacing={0.75} sx={{ m: 0 }}>
              {columns.map((column) => (
                <Box key={column.header} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Box component="dt" sx={{ color: 'text.secondary', flexShrink: 0 }}>
                    {column.header}
                  </Box>
                  <Box component="dd" sx={{ m: 0, textAlign: 'right', overflowWrap: 'anywhere', minWidth: 0 }}>
                    {column.render(row)}
                  </Box>
                </Box>
              ))}
            </Stack>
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
