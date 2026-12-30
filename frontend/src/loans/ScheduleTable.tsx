import Check from '@mui/icons-material/Check';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Box from '@mui/material/Box';
import { useState } from 'react';
import { useOutletContext } from 'react-router';
import type { Installment, LoanDetail } from '../api/types';
import type { ClientListContext } from '../clients/clientList';
import { AmountList } from '../shared/AmountList';
import { formatDate, formatMoney } from '../shared/format';
import { INSTALLMENT_STATUS_LABEL } from '../shared/labels';
import { FilterGroup, DenseButton, ListTools } from '../shared/ListTools';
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
const WAIVED = { header: 'Interés condonado', field: 'interestWaived' } as const;
type AmountColumn = (typeof AMOUNTS)[number] | typeof WAIVED;

/** El interés condonado solo aparece en un préstamo liquidado. */
function amountColumns({ scheduleTotals }: LoanDetail): AmountColumn[] {
  return scheduleTotals.interestWaived > 0 ? [...AMOUNTS.slice(0, -1), WAIVED, AMOUNTS[AMOUNTS.length - 1]] : [...AMOUNTS];
}

/** Cronograma completo, con filtro por estado y los totales que entrega el servidor. */
export function ScheduleTable({ loan }: { loan: LoanDetail }) {
  const { dense } = useOutletContext<ClientListContext>();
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
    ...amountColumns(loan).map(({ header, field }) => ({
      header,
      numeric: true,
      render: (installment: Installment) => <Amount value={installment[field]} strong={field === 'pendingAmount'} />,
      total: totals && formatMoney(totals[field]),
    })),
  ];

  return (
    <Panel title="Cronograma">
      <ListTools>
        <FilterGroup
          label="Filtrar cuotas"
          value={shown}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: 'Todas', count: rows.ALL.length },
            ...(rows.OVERDUE.length > 0
              ? [{ value: 'OVERDUE' as const, label: 'Vencidas', count: rows.OVERDUE.length }]
              : []),
            { value: 'PENDING', label: 'Por pagar', count: rows.PENDING.length, disabled: rows.PENDING.length === 0 },
            { value: 'PAID', label: 'Pagadas', count: rows.PAID.length, disabled: rows.PAID.length === 0 },
          ]}
        />
        <DenseButton />
      </ListTools>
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
        listTotals={totals && <AmountList items={amountItems(loan, totals)} />}
      />
      {loan.principalPrepaid > 0 && (
        <Box
          component="p"
          sx={{ m: 0, px: { xs: 2, lg: 2.25 }, py: 1.5, borderTop: 1, borderColor: 'divider', color: 'text.secondary' }}
        >
          Hubo un abono a capital. Por eso las cuotas vigentes suman menos capital que el aprobado.
        </Box>
      )}
    </Panel>
  );
}

const amountItems = (loan: LoanDetail, amounts: Pick<Installment, AmountColumn['field']>) =>
  amountColumns(loan).map(({ header, field }) => ({ label: header, value: formatMoney(amounts[field]) }));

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
        <AmountList items={amountItems(loan, installment)} />
      </Box>
      <Status installment={installment} loan={loan} />
    </>
  );
}
