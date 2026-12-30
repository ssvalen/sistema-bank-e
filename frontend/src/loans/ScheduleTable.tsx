import Check from '@mui/icons-material/Check';
import DensitySmall from '@mui/icons-material/DensitySmall';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { useState } from 'react';
import { useOutletContext } from 'react-router';
import type { Installment, LoanDetail } from '../api/types';
import type { ClientListContext } from '../clients/clientList';
import { AmountList } from '../shared/AmountList';
import { formatDate, formatMoney } from '../shared/format';
import { INSTALLMENT_STATUS_LABEL } from '../shared/labels';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { color } from '../theme';
import { isCurrent } from './installments';
import { isOverdue } from './overdue';

type Filter = 'ALL' | 'OVERDUE' | 'PENDING' | 'PAID';

const AMOUNTS = [
  { header: 'Capital', field: 'principalDue' },
  { header: 'Interés', field: 'interestDue' },
  { header: 'Total', field: 'totalDue' },
  { header: 'Capital pagado', field: 'principalPaid' },
  { header: 'Interés pagado', field: 'interestPaid' },
  { header: 'Por pagar', field: 'pendingAmount' },
] as const;

/** Cronograma completo, con filtro por estado y los totales que entrega el servidor. */
export function ScheduleTable({ loan }: { loan: LoanDetail }) {
  const { dense, setDense } = useOutletContext<ClientListContext>();
  const [filter, setFilter] = useState<Filter>('ALL');
  const rows: Record<Filter, Installment[]> = {
    ALL: loan.schedule,
    OVERDUE: loan.schedule.filter((installment) => isOverdue(installment, loan)),
    PENDING: loan.schedule.filter(({ status }) => status !== 'PAID'),
    PAID: loan.schedule.filter(({ status }) => status === 'PAID'),
  };
  // Un pago puede dejar vacío el filtro elegido.
  const shown = rows[filter].length > 0 ? filter : 'ALL';
  // Los totales son de todo el cronograma y no corresponden a una parte.
  const totals = shown === 'ALL' ? loan.scheduleTotals : undefined;

  const columns: Column<Installment>[] = [
    { header: 'Cuota', render: ({ number }) => number, total: totals && 'Totales' },
    { header: 'Vencimiento', render: ({ dueDate }) => formatDate(dueDate) },
    { header: 'Estado', render: (installment) => <Status installment={installment} loan={loan} /> },
    ...AMOUNTS.map(({ header, field }) => ({
      header,
      numeric: true,
      render: (installment: Installment) => <Amount value={installment[field]} strong={field === 'pendingAmount'} />,
      total: totals && formatMoney(totals[field]),
    })),
  ];

  return (
    <Panel title="Cronograma">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          px: { xs: 2, lg: 2.25 },
          py: 1.25,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <ToggleButtonGroup
          exclusive
          value={shown}
          aria-label="Filtrar cuotas"
          onChange={(_, next: Filter | null) => next && setFilter(next)}
          sx={{ width: { xs: '100%', md: 'auto' } }}
        >
          <ToggleButton value="ALL">Todas ({rows.ALL.length})</ToggleButton>
          {rows.OVERDUE.length > 0 && <ToggleButton value="OVERDUE">Vencidas ({rows.OVERDUE.length})</ToggleButton>}
          <ToggleButton value="PENDING" disabled={rows.PENDING.length === 0}>
            Por pagar ({rows.PENDING.length})
          </ToggleButton>
          <ToggleButton value="PAID" disabled={rows.PAID.length === 0}>
            Pagadas ({rows.PAID.length})
          </ToggleButton>
        </ToggleButtonGroup>
        <Button
          variant="outlined"
          size="small"
          startIcon={<DensitySmall />}
          aria-pressed={dense}
          onClick={() => setDense(!dense)}
          sx={{ display: { xs: 'none', md: 'inline-flex' }, '&[aria-pressed=true]': { bgcolor: color.indigo100 } }}
        >
          Vista compacta
        </Button>
      </Box>
      <ResponsiveTable
        label="Cronograma de cuotas"
        columns={columns}
        rows={rows[shown]}
        rowKey={({ number }) => number}
        dense={dense}
        tone={(installment) =>
          isOverdue(installment, loan) ? 'overdue' : isCurrent(installment, loan) ? 'current' : undefined
        }
        summary={(installment) => <InstallmentItem installment={installment} loan={loan} />}
        listTotals={totals && <AmountList items={amountItems(totals)} />}
      />
    </Panel>
  );
}

const amountItems = (amounts: Pick<Installment, (typeof AMOUNTS)[number]['field']>) =>
  AMOUNTS.map(({ header, field }) => ({ label: header, value: formatMoney(amounts[field]) }));

function Amount({ value, strong }: { value: number; strong: boolean }) {
  return (
    <Box component="span" sx={value === 0 ? { color: color.gray500 } : strong ? { fontWeight: 700 } : undefined}>
      {formatMoney(value)}
    </Box>
  );
}

interface InstallmentProps {
  installment: Installment;
  loan: LoanDetail;
}

function Status({ installment, loan }: InstallmentProps) {
  const overdue = isOverdue(installment, loan);
  const Icon = overdue
    ? WarningAmberOutlined
    : installment.status === 'PAID'
      ? Check
      : isCurrent(installment, loan)
        ? ScheduleOutlined
        : null;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        ...(overdue && { color: color.red700, fontWeight: 600 }),
      }}
    >
      {Icon && <Icon sx={{ fontSize: 16 }} />}
      <span>{INSTALLMENT_STATUS_LABEL[installment.status] + (overdue ? ', en atraso' : '')}</span>
    </Box>
  );
}

/** En teléfono cada cuota muestra lo esencial y se abre para ver el desglose. */
function InstallmentItem({ installment, loan }: InstallmentProps) {
  const { number, dueDate, status, totalDue, pendingAmount } = installment;
  return (
    <>
      <Box component="details" sx={{ '& summary': { py: 1, cursor: 'pointer', color: 'primary.main', fontWeight: 600 } }}>
        <summary>
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              justifyContent: 'space-between',
              width: 'calc(100% - 20px)',
              color: 'text.primary',
              verticalAlign: 'top',
            }}
          >
            <span>
              {number}. {formatDate(dueDate)}
            </span>
            <b>{formatMoney(status === 'PAID' ? totalDue : pendingAmount)}</b>
          </Box>
        </summary>
        <AmountList items={amountItems(installment)} />
      </Box>
      <Status installment={installment} loan={loan} />
    </>
  );
}
