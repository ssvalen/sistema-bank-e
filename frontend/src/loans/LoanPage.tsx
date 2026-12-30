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
import type { PaymentAttempt } from '../payments/attemptStore';
import { PaymentDialog, type PaymentStep } from '../payments/PaymentDialog';
import { PaymentHistory } from '../payments/PaymentHistory';
import { coveredInstallments, lastDueDateAfter } from '../payments/paymentText';
import { PrepaymentDialog, type PrepaymentStep } from '../payments/PrepaymentDialog';
import { lastValidPayment } from '../payments/reversals';
import { SettlementDialog, type SettlementStep } from '../payments/SettlementDialog';
import { usePayment } from '../payments/usePayment';
import { AmountList } from '../shared/AmountList';
import { LoadError, Loading } from '../shared/Feedback';
import { formatDate, formatInstantDay, formatMoney, formatMonths, formatRate } from '../shared/format';
import { PageHeader } from '../shared/PageHeader';
import { Panel } from '../shared/Panel';
import { useRouteId } from '../shared/routeId';
import { LoanStatusChips } from '../shared/StatusChip';
import { SIDE_PANEL_WIDTH } from '../theme';
import { InstallmentCalendar } from './InstallmentCalendar';
import { LoanBalances } from './LoanBalances';
import { OtherOperations } from './OtherOperations';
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

type OpenOperation =
  | { operation: 'PAYMENT'; step: PaymentStep }
  | { operation: 'PREPAYMENT'; step: PrepaymentStep }
  | { operation: 'SETTLEMENT'; step: SettlementStep };

/** Saldos, calendario y pagos de un préstamo. El cobro se abre al lado, sin tapar el calendario. */
function LoanContent({ loan }: { loan: LoanDetail }) {
  const { canPay } = useCurrentUser();
  const { data: client } = useQuery(queries.client(loan.clientId));
  const clientName = client && `${client.firstName} ${client.lastName}`;
  const { attempt } = usePayment(loan.id);
  const [open, setOpen] = useState<OpenOperation | null>(null);
  const close = () => setOpen(null);
  // Un pago propio sin confirmar se resuelve desde el aviso general antes de cobrar otro.
  // El botón se conserva mientras se cobra para devolverle el foco al cerrar.
  const canStart = canPay && loan.status === 'ACTIVE' && (open !== null || !attempt?.unresolved);
  const charging = open !== null && open.step !== 'receipt' && open.step !== 'blocked';
  const otherOperation = open && open.operation !== 'PAYMENT' ? open.operation : null;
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
        actions={canStart && loan.maxPayable > 0 && <StartPayment loan={loan} hidden={charging} onStart={() => setOpen({ operation: 'PAYMENT', step: 'amount' })} />}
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

      {loan.status === 'PAID_OFF' && <SettledNotice loanId={loan.id} />}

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
            {open?.operation === 'SETTLEMENT' && open.step === 'quote' ? (
              <SettlementCalendar loan={loan} />
            ) : (
              <InstallmentCalendar loan={loan} {...(open?.step === 'confirm' && calendarEffect(attempt))} />
            )}
          </Panel>
          <Box sx={hiddenWhileCharging}>
            <PaymentHistory loan={loan} clientName={clientName} />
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
          {canPay && (loan.status === 'ACTIVE' || otherOperation) && (
            <OtherOperations
              loan={loan}
              open={otherOperation}
              unresolved={Boolean(attempt?.unresolved)}
              onStart={(operation) =>
                setOpen(
                  operation === 'SETTLEMENT' ? { operation, step: 'quote' } : { operation, step: 'amount' },
                )
              }
            />
          )}
          <Conditions loan={loan} />
        </Box>
      </Box>

      <Box sx={hiddenWhileCharging}>
        <ScheduleTable loan={loan} />
      </Box>

      {canPay && open?.operation === 'PAYMENT' && (
        <PaymentDialog
          loan={loan}
          clientName={clientName}
          step={open.step}
          onStep={(step) => setOpen({ operation: 'PAYMENT', step })}
          onClose={close}
        />
      )}
      {canPay && open?.operation === 'PREPAYMENT' && (
        <PrepaymentDialog
          loan={loan}
          clientName={clientName}
          step={open.step}
          onStep={(step) => setOpen({ operation: 'PREPAYMENT', step })}
          onClose={close}
          onSettle={() => setOpen({ operation: 'SETTLEMENT', step: 'quote' })}
          onPay={() => setOpen({ operation: 'PAYMENT', step: 'amount' })}
        />
      )}
      {canPay && open?.operation === 'SETTLEMENT' && (
        <SettlementDialog
          loan={loan}
          clientName={clientName}
          step={open.step}
          onStep={(step) => setOpen({ operation: 'SETTLEMENT', step })}
          onClose={close}
        />
      )}
    </Box>
  );
}

const calendarEffect = (attempt: PaymentAttempt | undefined) => ({
  allocations: coveredInstallments(attempt),
  lastDueDate: lastDueDateAfter(attempt),
});

/** Señala las cuotas del importe que consulta el panel de liquidación, sin pedirlo otra vez. */
function SettlementCalendar({ loan }: { loan: LoanDetail }) {
  const { data, isFetching } = useQuery({ ...queries.settlement(loan.id), enabled: false });
  return <InstallmentCalendar loan={loan} allocations={isFetching ? undefined : data?.allocations} />;
}

/** Explica por qué un préstamo pagado tiene interés sin cobrar. */
function SettledNotice({ loanId }: { loanId: number }) {
  const { data } = useQuery(queries.payments(loanId));
  const last = data && lastValidPayment(data);
  if (last?.kind !== 'SETTLEMENT') return null;
  return (
    <Alert severity="success">
      Liquidado el {formatInstantDay(last.paidAt)} con el recibo {last.id}. No se cobraron{' '}
      {formatMoney(last.interestWaived ?? 0)} de interés.
    </Alert>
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
          { label: loan.principalPrepaid > 0 ? 'Plazo aprobado' : 'Plazo', value: formatMonths(loan.termMonths) },
          { label: 'Fecha de desembolso', value: formatDate(loan.disbursementDate) },
        ]}
      />
    </Panel>
  );
}
