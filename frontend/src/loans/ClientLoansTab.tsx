import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link as RouterLink, useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { Client, LoanSummary } from '../api/types';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatDate, formatMoney } from '../shared/format';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { LoanConditionChip, LoanStatusChips } from '../shared/StatusChip';
import { color } from '../theme';
import { PrincipalBar } from './PrincipalBar';
import { formatProgress } from './progress';

const muted = { color: color.gray500 };

const COLUMNS: Column<LoanSummary>[] = [
  { header: 'Préstamo', sortBy: ({ id }) => id, render: (loan) => <LoanLink loan={loan}>{loan.id}</LoanLink> },
  { header: 'Estado', render: (loan) => <LoanStatusChips loan={loan} /> },
  {
    header: 'Capital aprobado',
    numeric: true,
    sortBy: ({ principal }) => principal,
    render: ({ principal }) => formatMoney(principal),
  },
  {
    header: 'Saldo pendiente',
    numeric: true,
    sortBy: ({ principalBalance }) => principalBalance,
    render: ({ principalBalance }) => <b>{formatMoney(principalBalance)}</b>,
  },
  {
    header: 'Capital pagado',
    render: (loan) => (
      <Box sx={{ width: 100 }}>
        {formatProgress(loan)}
        <PrincipalBar loan={loan} height={6} />
      </Box>
    ),
  },
  {
    header: 'Importe vencido',
    numeric: true,
    sortBy: ({ overdueAmount }) => overdueAmount,
    render: ({ overdueAmount }) => <Overdue amount={overdueAmount} />,
  },
  {
    header: 'Próxima cuota',
    numeric: true,
    render: ({ nextInstallment }) =>
      nextInstallment ? (
        <>
          {formatMoney(nextInstallment.pendingAmount)}
          <Box sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>{formatDate(nextInstallment.dueDate)}</Box>
        </>
      ) : (
        <Box component="span" sx={muted}>
          Ninguna
        </Box>
      ),
  },
  {
    header: 'Desembolso',
    sortBy: ({ disbursementDate }) => disbursementDate,
    render: ({ disbursementDate }) => formatDate(disbursementDate),
  },
];

function LoanLink({ loan, children }: { loan: LoanSummary; children: ReactNode }) {
  return (
    <Link
      component={RouterLink}
      to={`/prestamos/${loan.id}`}
      aria-label={`Ver cronograma y pagos del préstamo ${loan.id}`}
      sx={{ fontWeight: 600 }}
    >
      {children}
    </Link>
  );
}

function Overdue({ amount }: { amount: number }) {
  return (
    <Box component="span" sx={amount > 0 ? { color: 'error.main', fontWeight: 600 } : muted}>
      {formatMoney(amount)}
    </Box>
  );
}

function LoanItem({ loan }: { loan: LoanSummary }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 0.5,
        '& > div': { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 },
      }}
    >
      <div>
        <LoanLink loan={loan}>Préstamo {loan.id}</LoanLink>
        <LoanConditionChip loan={loan} />
      </div>
      <div>
        <Box component="span" sx={{ color: 'text.secondary' }}>
          Saldo pendiente
        </Box>
        <b>{formatMoney(loan.principalBalance)}</b>
      </div>
      {loan.overdueAmount > 0 && (
        <div>
          <Box component="span" sx={{ color: 'text.secondary' }}>
            Importe vencido
          </Box>
          <Overdue amount={loan.overdueAmount} />
        </div>
      )}
      <PrincipalBar loan={loan} height={10} />
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {formatProgress(loan)} de {formatMoney(loan.principal)} pagado
      </Box>
    </Box>
  );
}

/** Todos los préstamos de un cliente. */
export function ClientLoansTab() {
  const client = useOutletContext<Client>();
  const { data, error, refetch } = useQuery(queries.clientLoans(client.id));

  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Panel label="Préstamos del cliente">
      {!data ? (
        <Loading label="Cargando préstamos" />
      ) : data.length === 0 ? (
        <Empty icon={CalendarMonthOutlined} title="Este cliente no tiene préstamos">
          Se crean al aprobar una solicitud.
        </Empty>
      ) : (
        <ResponsiveTable
          label="Préstamos"
          columns={COLUMNS}
          rows={data}
          rowKey={({ id }) => id}
          initialSort={{ header: 'Desembolso', direction: 'desc' }}
          summary={(loan) => <LoanItem loan={loan} />}
        />
      )}
    </Panel>
  );
}
