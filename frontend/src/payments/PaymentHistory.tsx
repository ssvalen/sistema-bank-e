import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatInstant, formatMoney } from '../shared/format';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { ReceiptDialog } from './ReceiptDialog';

export function PaymentHistory({ loanId, clientName }: { loanId: number; clientName?: string }) {
  const [selected, setSelected] = useState<Payment | null>(null);
  const { data, error, refetch } = useQuery(queries.payments(loanId));

  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (!data) {
    return (
      <Panel>
        <Loading label="Cargando pagos" rows={3} />
      </Panel>
    );
  }
  if (data.length === 0) {
    return (
      <Panel>
        <Empty title="Todavía no hay pagos registrados" />
      </Panel>
    );
  }

  const columns: Column<Payment>[] = [
    { header: 'Recibo', render: ({ id }) => id },
    { header: 'Fecha', render: ({ paidAt }) => formatInstant(paidAt) },
    { header: 'Monto', numeric: true, render: ({ amount }) => formatMoney(amount) },
    {
      header: 'Saldo después del pago',
      numeric: true,
      render: ({ principalBalanceAfter }) => formatMoney(principalBalanceAfter),
    },
    { header: 'Cajero', render: ({ receivedBy }) => receivedBy },
    {
      header: 'Detalle',
      render: (payment) => (
        <Button size="small" aria-label={`Ver recibo ${payment.id}`} onClick={() => setSelected(payment)}>
          Ver recibo
        </Button>
      ),
    },
  ];

  return (
    <>
      <Panel>
        <ResponsiveTable label="Pagos" columns={columns} rows={data} rowKey={({ id }) => id} />
      </Panel>
      {selected && <ReceiptDialog payment={selected} clientName={clientName} onClose={() => setSelected(null)} />}
    </>
  );
}
