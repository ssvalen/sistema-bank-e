import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { installmentRange } from '../loans/installments';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatInstant, formatMoney } from '../shared/format';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { ReceiptDialog } from './ReceiptDialog';

const PAGE_SIZE = 5;

/** Pagos de un préstamo, del más reciente al más antiguo, con su recibo. */
export function PaymentHistory({ loanId, clientName }: { loanId: number; clientName?: string }) {
  const [selected, setSelected] = useState<Payment | null>(null);
  const { data, error, refetch } = useQuery(queries.payments(loanId));

  const receiptButton = (payment: Payment) => (
    <Button size="small" aria-label={`Ver recibo ${payment.id}`} onClick={() => setSelected(payment)}>
      Ver recibo
    </Button>
  );
  const columns: Column<Payment>[] = [
    { header: 'Recibo', sortBy: ({ id }) => id, render: ({ id }) => id },
    { header: 'Fecha', sortBy: ({ paidAt }) => Date.parse(paidAt), render: ({ paidAt }) => formatInstant(paidAt) },
    { header: 'Cuotas', render: ({ allocations }) => installmentRange(allocations) },
    {
      header: 'Monto',
      numeric: true,
      sortBy: ({ amount }) => amount,
      render: ({ amount }) => <b>{formatMoney(amount)}</b>,
    },
    {
      header: 'Saldo después',
      numeric: true,
      render: ({ principalBalanceAfter }) => formatMoney(principalBalanceAfter),
    },
    { header: 'Cajero', render: ({ receivedBy }) => receivedBy },
    { header: 'Detalle', hideHeader: true, numeric: true, render: receiptButton },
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
                  <b>{formatMoney(payment.amount)}</b>
                  <span>{formatInstant(payment.paidAt)}</span>
                </div>
                <div>
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    Recibo {payment.id}, {payment.allocations.length === 1 ? 'cuota' : 'cuotas'}{' '}
                    {installmentRange(payment.allocations)}
                  </Box>
                  {receiptButton(payment)}
                </div>
              </Box>
            )}
          />
        )}
      </Panel>
      {selected && <ReceiptDialog payment={selected} clientName={clientName} onClose={() => setSelected(null)} />}
    </>
  );
}
