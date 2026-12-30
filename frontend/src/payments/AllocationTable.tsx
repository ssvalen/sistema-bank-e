import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableFooter from '@mui/material/TableFooter';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { Allocation, AllocationTotals } from '../api/types';
import { formatMoney } from '../shared/format';

export interface AllocationTableProps {
  allocations: Allocation[];
  totals: AllocationTotals;
}

/** Reparto de un pago entre cuotas, con los totales que entrega el servidor. */
export function AllocationTable({ allocations, totals }: AllocationTableProps) {
  return (
    <Table size="small">
      <caption>Distribución del pago</caption>
      <TableHead>
        <TableRow>
          <TableCell>Cuota</TableCell>
          <TableCell align="right">Interés</TableCell>
          <TableCell align="right">Capital</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {allocations.map(({ installmentNumber, interest, principal }) => (
          <TableRow key={installmentNumber}>
            <TableCell>{installmentNumber}</TableCell>
            <TableCell align="right">{formatMoney(interest)}</TableCell>
            <TableCell align="right">{formatMoney(principal)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell>Totales</TableCell>
          <TableCell align="right">{formatMoney(totals.interest)}</TableCell>
          <TableCell align="right">{formatMoney(totals.principal)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}
