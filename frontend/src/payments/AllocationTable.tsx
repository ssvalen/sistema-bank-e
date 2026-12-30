import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import type { Allocation } from '../api/types';
import { formatMoney } from '../shared/format';

export function AllocationTable({ allocations }: { allocations: Allocation[] }) {
  return (
    <Table size="small" aria-label="Distribución del pago">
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
    </Table>
  );
}
