import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { formatMoney } from '../shared/format';
import type { PaymentAttempt } from './attemptStore';
import { ReceiptDialog } from './ReceiptDialog';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

interface RetryPaymentDialogProps {
  attempt: PaymentAttempt;
  onClose: () => void;
}

/** Repite el envío con la misma clave y el mismo monto, sin previsualizar: el pago pudo haberse aplicado ya. */
export function RetryPaymentDialog({ attempt: { loanId, amount }, onClose }: RetryPaymentDialogProps) {
  const titleId = useId();
  const { confirm, pending } = usePayment(loanId);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [error, setError] = useState<unknown>(null);
  const { data: loan } = useQuery(queries.loan(loanId));
  const { data: client } = useQuery({ ...queries.client(loan?.clientId ?? 0), enabled: loan !== undefined });
  const clientName = client && `${client.firstName} ${client.lastName}`;
  const rejected = isDefinitiveRejection(error);

  async function retry() {
    setError(null);
    try {
      const payment = await confirm();
      if (payment) setReceipt(payment);
    } catch (failure) {
      setError(failure);
    }
  }

  if (receipt) return <ReceiptDialog payment={receipt} clientName={clientName} justRegistered onClose={onClose} />;
  return (
    <Dialog open maxWidth="xs" fullWidth aria-labelledby={titleId} onClose={pending ? undefined : onClose}>
      <DialogTitle id={titleId}>Reintentar pago de {formatMoney(amount)}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography>
            {clientName ? `${clientName}, préstamo ${loanId}.` : `Préstamo ${loanId}.`} Se enviará el mismo pago. Si ya
            quedó registrado, recibirá su recibo y no se cobrará dos veces.
          </Typography>
          {error !== null && (
            <Alert severity={rejected ? 'error' : 'warning'}>
              {rejected && 'El pago no quedó registrado. '}
              {paymentErrorMessage(error)}
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={pending} autoFocus={rejected}>
          Cerrar
        </Button>
        {!rejected && (
          <Button variant="contained" onClick={() => void retry()} loading={pending} autoFocus>
            Reintentar pago
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
