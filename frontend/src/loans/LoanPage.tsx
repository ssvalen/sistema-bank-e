import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { LoanDetail } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NotFoundPage } from '../layout/MessagePages';
import { PaymentDialog, type PaymentStep } from '../payments/PaymentDialog';
import { PaymentHistory } from '../payments/PaymentHistory';
import { coveredInstallments } from '../payments/paymentText';
import { usePayment } from '../payments/usePayment';
import { AmountList } from '../shared/AmountList';
import { LoadError, Loading } from '../shared/Feedback';
import { formatDate, formatMoney, formatMonths, formatRate } from '../shared/format';
import { PageHeader } from '../shared/PageHeader';
import { Panel } from '../shared/Panel';
import { useRouteId } from '../shared/routeId';
import { LoanStatusChips } from '../shared/StatusChip';
import { SIDE_PANEL_WIDTH } from '../theme';
import { InstallmentCalendar } from './InstallmentCalendar';
import { LoanBalances } from './LoanBalances';
import { ScheduleTable } from './ScheduleTable';

const CLIENTS = { label: 'Clientes', to: '/clientes' };

export function LoanPage() {
  const id = useRouteId();
  return id === null ? <NotFoundPage /> : <Loan key={id} id={id} />;
}

function Loan({ id }: { id: number }) {
  const { data: loan, error, refetch } = useQuery(queries.loan(id));

  if (hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  if (loan) return <LoanContent loan={loan} />;
  return (
    <>
      <PageHeader title={`Préstamo ${id}`} parents={[CLIENTS]} />
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Panel>
          <Loading label="Cargando préstamo" rows={8} />
        </Panel>
      )}
    </>
  );
}

const STACK = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: { xs: 2, md: 2.5 } };

/** Saldos, calendario y pagos de un préstamo. El cobro se abre al lado, sin tapar el calendario. */
function LoanContent({ loan }: { loan: LoanDetail }) {
  const { canPay } = useCurrentUser();
  const { data: client } = useQuery(queries.client(loan.clientId));
  const clientName = client && `${client.firstName} ${client.lastName}`;
  const { attempt } = usePayment(loan.id);
  const [step, setStep] = useState<PaymentStep | null>(null);
  // Un pago propio sin confirmar se resuelve desde el aviso general antes de cobrar otro.
  // El botón se conserva mientras se cobra para devolverle el foco al cerrar.
  const canStart = canPay && loan.status === 'ACTIVE' && (step !== null || !attempt?.unresolved);
  const charging = step === 'amount' || step === 'confirm';
  const hiddenWhileCharging = { display: { md: charging ? 'none' : 'block' } };

  return (
    <Box
      sx={{
        ...STACK,
        pr: charging ? { md: `${SIDE_PANEL_WIDTH.md}px`, lg: `${SIDE_PANEL_WIDTH.lg}px` } : undefined,
      }}
    >
      <PageHeader
        title={`Préstamo ${loan.id}`}
        parents={[CLIENTS, { label: clientName ?? 'Cliente', to: `/clientes/${loan.clientId}` }]}
        actions={canStart && loan.maxPayable > 0 && <StartPayment loan={loan} hidden={charging} onStart={() => setStep('amount')} />}
      >
        <LoanStatusChips loan={loan} />
        {clientName && (
          <span>
            Cliente:{' '}
            <Link component={RouterLink} to={`/clientes/${loan.clientId}`} sx={{ display: 'inline-block', py: '2px' }}>
              {clientName}
            </Link>
          </span>
        )}
      </PageHeader>

      {canStart && loan.maxPayable <= 0 && (
        <Alert severity="info">
          La cuota en curso ya está pagada. Las cuotas siguientes no se pueden adelantar.
        </Alert>
      )}

      <LoanBalances loan={loan} narrow={charging} />

      <Box
        sx={{
          ...STACK,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: charging ? 'minmax(0, 1fr)' : 'minmax(0, 1fr) 312px' },
          alignItems: 'start',
        }}
      >
        <Box sx={STACK}>
          <Panel title="Calendario de cuotas" padded>
            <InstallmentCalendar loan={loan} allocations={step === 'confirm' ? coveredInstallments(attempt) : undefined} />
          </Panel>
          <Box sx={hiddenWhileCharging}>
            <PaymentHistory loanId={loan.id} clientName={clientName} />
          </Box>
        </Box>
        <Box
          sx={{
            ...STACK,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: charging || !loan.nextInstallment ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))',
              lg: 'minmax(0, 1fr)',
            },
          }}
        >
          <NextInstallment loan={loan} />
          <Conditions loan={loan} />
        </Box>
      </Box>

      <Box sx={hiddenWhileCharging}>
        <ScheduleTable loan={loan} />
      </Box>

      {canPay && step && (
        <PaymentDialog
          loan={loan}
          clientName={clientName}
          step={step}
          onStep={setStep}
          onClose={() => setStep(null)}
        />
      )}
    </Box>
  );
}

interface StartPaymentProps {
  loan: LoanDetail;
  hidden: boolean;
  onStart: () => void;
}

/** En teléfono el botón queda fijo al pie para tenerlo siempre a mano. */
function StartPayment({ loan, hidden, onStart }: StartPaymentProps) {
  return (
    <Box
      sx={{
        // Sigue en la página para recuperar el foco al cerrar el cobro.
        display: { xs: 'flex', md: hidden ? 'none' : 'flex' },
        alignItems: 'center',
        gap: 1.5,
        position: { xs: 'fixed', md: 'static' },
        inset: 'auto 0 0',
        zIndex: { xs: 'appBar', md: 'auto' },
        px: { xs: 2, md: 0 },
        py: { xs: 1.25, md: 0 },
        bgcolor: { xs: 'background.paper', md: 'transparent' },
        borderTop: { xs: 1, md: 0 },
        borderColor: { xs: 'divider' },
        color: 'text.secondary',
      }}
    >
      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' }, '& b': { color: 'text.primary' } }}>
        Hoy se pueden recibir hasta <b>{formatMoney(loan.maxPayable)}</b> en efectivo.
      </Box>
      <Button variant="contained" onClick={onStart} sx={{ flex: { xs: 1, md: 'none' } }}>
        Registrar pago
      </Button>
    </Box>
  );
}

function NextInstallment({ loan: { nextInstallment: next } }: { loan: LoanDetail }) {
  if (!next) return null;
  return (
    <Panel title="Próxima cuota" padded>
      <Box component="p" sx={{ m: 0, mb: 0.75 }}>
        <b>Número {next.number}</b>, vence el {formatDate(next.dueDate)}
      </Box>
      <AmountList
        items={[
          { label: 'Capital', value: formatMoney(next.principalDue) },
          { label: 'Interés', value: formatMoney(next.interestDue) },
          { label: 'Capital pagado', value: formatMoney(next.principalPaid) },
          { label: 'Interés pagado', value: formatMoney(next.interestPaid) },
          { label: 'Importe pendiente', value: formatMoney(next.pendingAmount), total: true },
        ]}
      />
    </Panel>
  );
}

function Conditions({ loan }: { loan: LoanDetail }) {
  return (
    <Panel title="Condiciones" padded>
      <AmountList
        items={[
          { label: 'Capital aprobado', value: formatMoney(loan.principal) },
          { label: 'Cuota mensual', value: formatMoney(loan.installmentAmount) },
          { label: 'Tasa anual', value: formatRate(loan.annualRate) },
          { label: 'Plazo', value: formatMonths(loan.termMonths) },
          { label: 'Fecha de desembolso', value: formatDate(loan.disbursementDate) },
        ]}
      />
    </Panel>
  );
}
