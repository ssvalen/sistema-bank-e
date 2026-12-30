import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { LoanDetail } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NotFoundPage } from '../layout/MessagePages';
import { PaymentHistory } from '../payments/PaymentHistory';
import { PaymentPanel } from '../payments/PaymentPanel';
import { BackLink } from '../shared/BackLink';
import { Facts } from '../shared/Facts';
import { LoadError, Loading } from '../shared/Feedback';
import { formatDate, formatMoney, formatMonths, formatRate } from '../shared/format';
import { Panel } from '../shared/Panel';
import { PageHeader } from '../shared/PageHeader';
import { useRouteId } from '../shared/routeId';
import { LoanStatusChips } from '../shared/StatusChip';
import { ScheduleTable } from './ScheduleTable';

export function LoanPage() {
  const id = useRouteId();
  return id === null ? <NotFoundPage /> : <Loan key={id} id={id} />;
}

function Loan({ id }: { id: number }) {
  const { data: loan, error, refetch } = useQuery(queries.loan(id));

  if (hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  if (loan) return <LoanContent loan={loan} />;
  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  return (
    <Panel>
      <Loading label="Cargando préstamo" rows={8} />
    </Panel>
  );
}

function LoanContent({ loan }: { loan: LoanDetail }) {
  const { canPay } = useCurrentUser();
  const { data: client } = useQuery(queries.client(loan.clientId));
  const clientName = client && `${client.firstName} ${client.lastName}`;

  return (
    <Stack spacing={3}>
      <BackLink to={`/clientes/${loan.clientId}/prestamos`}>Préstamos del cliente</BackLink>
      <PageHeader
        title={`Préstamo ${loan.id}`}
        parents={[
          { label: 'Clientes', to: '/clientes' },
          { label: clientName ?? 'Cliente', to: `/clientes/${loan.clientId}` },
        ]}
      >
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <LoanStatusChips loan={loan} />
          {clientName && (
            <Typography component="span" sx={{ ml: 0.5 }}>
              Cliente:{' '}
              <Link component={RouterLink} to={`/clientes/${loan.clientId}`}>
                {clientName}
              </Link>
            </Typography>
          )}
        </Stack>
      </PageHeader>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' } }}>
        <Balances loan={loan} />
        <Conditions loan={loan} />
      </Box>

      {canPay && <PaymentPanel loan={loan} clientName={clientName} />}

      <Stack component="section" spacing={1.5} aria-labelledby="titulo-pagos">
        <Typography id="titulo-pagos" component="h2" variant="h2">
          Historial de pagos
        </Typography>
        <PaymentHistory loanId={loan.id} clientName={clientName} />
      </Stack>

      <Stack component="section" spacing={1.5} aria-labelledby="titulo-cronograma">
        <Typography id="titulo-cronograma" component="h2" variant="h2">
          Cronograma
        </Typography>
        <ScheduleTable loan={loan} />
      </Stack>
    </Stack>
  );
}

function Balances({ loan }: { loan: LoanDetail }) {
  return (
    <Paper variant="outlined" component="section" aria-label="Saldos" sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography color="textSecondary">Saldo pendiente</Typography>
      <Typography sx={{ fontSize: '2rem', fontWeight: 700, lineHeight: 1.2, mb: 2 }}>
        {formatMoney(loan.principalBalance)}
      </Typography>
      <Facts
        items={[
          { label: 'Importe vencido', value: formatMoney(loan.overdueAmount) },
          { label: 'Exigible hoy', value: formatMoney(loan.dueToday) },
          { label: 'Máximo que se puede pagar', value: formatMoney(loan.maxPayable) },
          { label: 'Total programado por pagar', value: formatMoney(loan.totalScheduledPending) },
        ]}
      />
    </Paper>
  );
}

function Conditions({ loan }: { loan: LoanDetail }) {
  const next = loan.nextInstallment;
  return (
    <Paper variant="outlined" component="section" aria-label="Condiciones" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2.5}>
        <Facts
          items={[
            { label: 'Capital aprobado', value: formatMoney(loan.principal) },
            { label: 'Cuota mensual', value: formatMoney(loan.installmentAmount) },
            { label: 'Tasa anual', value: formatRate(loan.annualRate) },
            { label: 'Plazo', value: formatMonths(loan.termMonths) },
            { label: 'Fecha de desembolso', value: formatDate(loan.disbursementDate) },
          ]}
        />
        {next && (
          <Box>
            <Typography component="h2" variant="h3" sx={{ mb: 1 }}>
              Próxima cuota: número {next.number}, vence el {formatDate(next.dueDate)}
            </Typography>
            <Typography color="textSecondary">Importe pendiente</Typography>
            <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2, mb: 1.5 }}>
              {formatMoney(next.pendingAmount)}
            </Typography>
            <Facts
              items={[
                { label: 'Capital', value: formatMoney(next.principalDue) },
                { label: 'Interés', value: formatMoney(next.interestDue) },
                { label: 'Capital pagado', value: formatMoney(next.principalPaid) },
                { label: 'Interés pagado', value: formatMoney(next.interestPaid) },
              ]}
            />
          </Box>
        )}
      </Stack>
    </Paper>
  );
}
