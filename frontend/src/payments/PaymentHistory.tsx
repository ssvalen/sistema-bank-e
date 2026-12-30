import UndoOutlined from '@mui/icons-material/UndoOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { queries } from '../api/queries';
import type { LoanDetail, Payment } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { installmentRange } from '../loans/installments';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatInstant, formatMoney } from '../shared/format';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { StatusChip } from '../shared/StatusChip';
import { color } from '../theme';
import { KIND_LABEL } from './paymentText';
import { ReceiptDialog } from './ReceiptDialog';
import { ReversalDialog } from './ReversalDialog';
import { lastValidPayment } from './reversals';
import { usePayment } from './usePayment';

const PAGE_SIZE = 5;

/** Pagos de un préstamo, del más reciente al más antiguo. El supervisor puede revertir el último vigente. */
export function PaymentHistory({ loan, clientName }: { loan: LoanDetail; clientName?: string }) {
  const { canSupervise } = useCurrentUser();
  const { attempt } = usePayment(loan.id);
  const [reversing, setReversing] = useState<Payment | null>(null);
  const [selected, setSelected] = useState<Payment | null>(null);
  const { data, error, refetch } = useQuery(queries.payments(loan.id));
  const reversible = canSupervise && !attempt?.unresolved && data ? lastValidPayment(data)?.id : undefined;

  const buttons = (payment: Payment) => (
    <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
      {payment.id === reversible && (
        <Button
          size="small"
          color="error"
          aria-label={`Revertir recibo ${payment.id}`}
          onClick={() => setReversing(payment)}
        >
          Revertir
        </Button>
      )}
      <Button size="small" aria-label={`Ver recibo ${payment.id}`} onClick={() => setSelected(payment)}>
        Ver recibo
      </Button>
    </Box>
  );
  const columns: Column<Payment>[] = [
    { header: 'Recibo', sortBy: ({ id }) => id, render: (payment) => <ReceiptNumber payment={payment} /> },
    {
      header: 'Fecha',
      sortBy: ({ paidAt }) => Date.parse(paidAt),
      render: ({ paidAt, reversal }) => (
        <>
          {formatInstant(paidAt)}
          {reversal && <Note>Reverso: {formatInstant(reversal.reversedAt)}</Note>}
        </>
      ),
    },
    {
      header: 'Cuotas',
      render: ({ kind, allocations }) => (
        <>
          {installmentRange(allocations)}
          {kind !== 'REGULAR' && <Note>{KIND_LABEL[kind]}</Note>}
        </>
      ),
    },
    {
      header: 'Monto',
      numeric: true,
      sortBy: ({ amount }) => amount,
      render: (payment) => <PaidAmount payment={payment} />,
    },
    {
      header: 'Saldo después',
      numeric: true,
      render: ({ principalBalanceAfter, reversal }) =>
        formatMoney(reversal ? reversal.principalBalanceAfter : principalBalanceAfter),
    },
    { header: 'Cajero', render: ({ receivedBy }) => receivedBy },
    { header: 'Detalle', hideHeader: true, numeric: true, render: buttons },
  ];

  return (
    <>
      <Panel title="Historial de pagos">
        {error ? (
          <Box sx={{ p: 2 }}>
            <LoadError error={error} onRetry={() => void refetch()} />
          </Box>
        ) : !data ? (
          <Loading label="Cargando pagos" rows={3} />
        ) : data.length === 0 ? (
          <Empty title="Todavía no hay pagos registrados" heading="h3" />
        ) : (
          <ResponsiveTable
            label="Pagos"
            columns={columns}
            rows={data}
            rowKey={({ id }) => id}
            initialSort={{ header: 'Fecha', direction: 'desc' }}
            pageSize={PAGE_SIZE}
            summary={(payment) => (
              <Box
                sx={{ '& > div': { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 } }}
              >
                <div>
                  <PaidAmount payment={payment} />
                  <span>{formatInstant(payment.paidAt)}</span>
                </div>
                <div>
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    Recibo {payment.id}, {coverage(payment)}
                  </Box>
                  {buttons(payment)}
                </div>
                {payment.reversal && (
                  <div>
                    <ReversedChip />
                    <Note>Reverso: {formatInstant(payment.reversal.reversedAt)}</Note>
                  </div>
                )}
              </Box>
            )}
          />
        )}
      </Panel>
      {selected && <ReceiptDialog payment={selected} clientName={clientName} onClose={() => setSelected(null)} />}
      {reversing && data && (
        <ReversalDialog
          loan={loan}
          payment={reversing}
          payments={data}
          clientName={clientName}
          onClose={() => setReversing(null)}
        />
      )}
    </>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ display: 'block', color: 'text.secondary', fontSize: '0.8125rem' }}>
      {children}
    </Box>
  );
}

const ReversedChip = () => <StatusChip tone="off" icon={UndoOutlined} label="Revertido" />;

function ReceiptNumber({ payment: { id, reversal } }: { payment: Payment }) {
  return (
    <>
      {id}
      {reversal && (
        <Box sx={{ mt: 0.25 }}>
          <ReversedChip />
        </Box>
      )}
    </>
  );
}

function PaidAmount({ payment: { amount, reversal } }: { payment: Payment }) {
  return reversal ? (
    <Box component="s" sx={{ color: color.gray600 }}>
      {formatMoney(amount)}
    </Box>
  ) : (
    <b>{formatMoney(amount)}</b>
  );
}

function coverage({ kind, allocations }: Payment): string {
  const installments = `${allocations.length === 1 ? 'cuota' : 'cuotas'} ${installmentRange(allocations)}`;
  if (kind === 'REGULAR') return installments;
  const label = KIND_LABEL[kind].toLowerCase();
  return allocations.length > 0 ? `${label}, ${installments}` : label;
}
