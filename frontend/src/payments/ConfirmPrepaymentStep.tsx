import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import type { LoanDetail, PrepaymentPreview, ScheduleSituation } from '../api/types';
import { InstallmentCalendar } from '../loans/InstallmentCalendar';
import { AmountList } from '../shared/AmountList';
import { formatDate, formatMoney } from '../shared/format';
import { visuallyHidden } from '../shared/visuallyHidden';
import { color } from '../theme';
import { ConfirmStep, type ConfirmStepControls } from './ConfirmStep';
import { lastDueDateAfter } from './paymentText';
import { RecentPaymentCheck } from './RecentPaymentCheck';
import { SavedInterest } from './SavedInterest';
import { useRecentPayments } from './useRecentPayments';

/** Compara el préstamo antes y después del abono, con los datos que entrega el servidor. */
export function ConfirmPrepaymentStep({ loan, ...controls }: ConfirmStepControls & { loan: LoanDetail }) {
  const { loanId, amount, prepayment } = controls.attempt;
  const recent = useRecentPayments(loanId, amount, 'PRINCIPAL');
  const [accepted, setAccepted] = useState(false);
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  const lastDueDate = lastDueDateAfter(controls.attempt);

  return (
    <ConfirmStep
      {...controls}
      title={`Confirmar abono de ${formatMoney(amount)}`}
      backLabel="Cambiar monto"
      confirmLabel="Confirmar abono"
      check={<RecentPaymentCheck noun="abono" recent={recent} accepted={accepted} onAccept={setAccepted} />}
      checking={recent.checking}
      blocked={!recent.unavailable && recent.matches.length > 0 && !accepted}
    >
      {prepayment && <Effect loan={loan} preview={prepayment} />}
      <AmountList items={[{ label: 'Efectivo por recibir', value: formatMoney(amount), total: true }]} />
      <Typography>
        Este abono no paga ninguna cuota. Cuente el efectivo antes de confirmar, porque solo un supervisor puede
        revertir el abono.
      </Typography>
      {narrow && lastDueDate && (
        <div>
          <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
            Cuotas que desaparecen
          </Typography>
          <InstallmentCalendar loan={loan} lastDueDate={lastDueDate} />
        </div>
      )}
    </ConfirmStep>
  );
}

const ROWS: { label: string; value: (situation: ScheduleSituation) => string | number }[] = [
  { label: 'Saldo pendiente', value: ({ principalBalance }) => formatMoney(principalBalance) },
  { label: 'Cuotas por pagar', value: ({ remainingInstallments }) => remainingInstallments },
  { label: 'Última cuota', value: ({ lastDueDate }) => formatDate(lastDueDate) },
  { label: 'Interés por pagar', value: ({ pendingInterest }) => formatMoney(pendingInterest) },
];

function Effect({ loan, preview: { before, after, interestSaved } }: { loan: LoanDetail; preview: PrepaymentPreview }) {
  // Si queda una sola cuota, absorbe el resto y puede ser menor que las anteriores.
  const keepsAmount = after.remainingInstallments > 1;
  const next = loan.nextInstallment;
  return (
    <>
      <Table size="small" aria-label="Efecto del abono">
        <TableHead>
          <TableRow>
            <TableCell>
              <span style={visuallyHidden}>Dato</span>
            </TableCell>
            <TableCell align="right">Antes</TableCell>
            <TableCell align="right">Después</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {ROWS.map(({ label, value }) => (
            <TableRow key={label}>
              <TableCell component="th" scope="row">
                {label}
              </TableCell>
              <TableCell align="right">{value(before)}</TableCell>
              <TableCell align="right" sx={{ bgcolor: color.sky100, fontWeight: 650 }}>
                {value(after)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <SavedInterest label="Interés que se deja de pagar" amount={interestSaved} />
      <AmountList
        items={[
          ...(keepsAmount
            ? [{ label: 'Cuota mensual', value: `${formatMoney(loan.installmentAmount)}, no cambia` }]
            : []),
          ...(next
            ? [{ label: 'Próxima cuota', value: formatDate(next.dueDate) + (keepsAmount ? ', se paga igual' : '') }]
            : []),
        ]}
      />
    </>
  );
}
