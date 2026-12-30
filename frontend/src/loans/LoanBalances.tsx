import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { LoanDetail } from '../api/types';
import { formatDate, formatMoney } from '../shared/format';
import { Panel } from '../shared/Panel';
import { isOverdue } from './overdue';
import { PrincipalBar } from './PrincipalBar';
import { formatProgress } from './progress';

interface LoanBalancesProps {
  loan: LoanDetail;
  /** Reduce el ancho y omite las notas mientras hay un cobro abierto al lado. */
  narrow: boolean;
}

/** Saldo del préstamo, avance y lo que se puede cobrar hoy. */
export function LoanBalances({ loan, narrow }: LoanBalancesProps) {
  const paid = loan.schedule.filter(({ status }) => status === 'PAID').length;
  const divider = { borderColor: 'divider', borderStyle: 'solid', borderWidth: 0 };
  return (
    <Panel label="Saldos">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: narrow ? '1fr' : '5fr 8fr' } }}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 1.5,
            px: 2.25,
            py: 2.25,
            ...divider,
            borderBottomWidth: { xs: 1, md: narrow ? 1 : 0 },
            borderRightWidth: { md: narrow ? 0 : 1 },
          }}
        >
          <div>
            <Typography sx={{ color: 'text.secondary' }}>Saldo pendiente</Typography>
            <Typography sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.015em' }}>
              {formatMoney(loan.principalBalance)}
            </Typography>
          </div>
          <div>
            <PrincipalBar loan={loan} height={10} />
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                gap: '4px 12px',
                mt: 1,
                color: 'text.secondary',
              }}
            >
              <span>
                {formatProgress(loan)} de {formatMoney(loan.principal)} pagado
              </span>
              <span>
                {paid} de {loan.schedule.length} cuotas
              </span>
            </Box>
          </div>
        </Box>
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            m: 0,
            '& > div': { px: { xs: 1.75, md: 2.25 }, py: 1.5, ...divider },
            '& > div:nth-of-type(even)': { borderLeftWidth: 1 },
            '& > div:nth-of-type(n + 3)': { borderTopWidth: 1 },
            '& dt': { color: 'text.secondary', fontSize: '0.8125rem' },
            '& dd': { m: 0 },
          }}
        >
          {figures(loan).map(({ label, value, note, alert }) => (
            <div key={label}>
              <dt>{label}</dt>
              <Box
                component="dd"
                sx={{
                  fontSize: { xs: '1.0625rem', md: '1.25rem' },
                  fontWeight: 650,
                  lineHeight: 1.3,
                  color: alert ? 'error.main' : undefined,
                }}
              >
                {formatMoney(value)}
              </Box>
              <Box
                component="dd"
                sx={{
                  color: 'text.secondary',
                  fontSize: '0.8125rem',
                  display: { md: narrow ? 'none' : 'block' },
                }}
              >
                {note}
              </Box>
            </div>
          ))}
        </Box>
      </Box>
    </Panel>
  );
}

function figures(loan: LoanDetail) {
  const overdue = loan.schedule.filter((installment) => isOverdue(installment, loan));
  const hasOverdue = loan.overdueAmount > 0 && overdue.length > 0;
  return [
    {
      label: 'Importe vencido',
      value: loan.overdueAmount,
      alert: loan.overdueAmount > 0,
      note: hasOverdue
        ? `${overdue.length === 1 ? '1 cuota' : `${overdue.length} cuotas`}, desde el ${formatDate(overdue[0].dueDate)}`
        : 'Sin cuotas vencidas',
    },
    {
      label: 'Exigible hoy',
      value: loan.dueToday,
      note:
        loan.dueToday <= 0 ? 'Nada por cobrar hoy' : loan.overdueAmount > 0 ? 'Incluye el importe vencido' : 'Vence hoy',
    },
    { label: 'Máximo que se puede pagar', value: loan.maxPayable, note: maximumNote(loan) },
    {
      label: 'Total programado por pagar',
      value: loan.totalScheduledPending,
      note: loan.totalScheduledPending > 0 ? 'Capital e interés pendientes' : 'Sin cuotas pendientes',
    },
  ];
}

function maximumNote({ status, maxPayable, overdueAmount }: LoanDetail): string {
  if (status === 'PAID_OFF') return 'Préstamo pagado';
  if (maxPayable <= 0) return 'La cuota en curso ya está pagada';
  return maxPayable > overdueAmount ? 'Incluye la cuota en curso' : 'Solo lo vencido';
}
