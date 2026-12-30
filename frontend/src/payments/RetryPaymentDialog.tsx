import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Payment } from '../api/types';
import { TextInput } from '../shared/TextInput';
import type { PaymentAttempt } from './attemptStore';
import { operationText } from './paymentText';
import { ReceiptDialog } from './ReceiptDialog';
import { REASON_RULES } from './reversalReason';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

interface RetryPaymentDialogProps {
  attempt: PaymentAttempt;
  onClose: () => void;
}

/** Repite el envío con la misma clave y los mismos datos, sin previsualizar porque pudo haberse aplicado ya. */
export function RetryPaymentDialog({ attempt, onClose }: RetryPaymentDialogProps) {
  const { loanId, operation, reason } = attempt;
  const titleId = useId();
  const { confirm, pending } = usePayment(loanId);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [error, setError] = useState<unknown>(null);
  const { control, handleSubmit } = useForm({ defaultValues: { reason: reason ?? '' } });
  const { data: loan } = useQuery(queries.loan(loanId));
  const { data: client } = useQuery({ ...queries.client(loan?.clientId ?? 0), enabled: loan !== undefined });
  const clientName = client && `${client.firstName} ${client.lastName}`;
  const text = operationText(attempt);
  const rejected = isDefinitiveRejection(error);
  // El motivo no se guarda en el navegador y falta después de una recarga.
  const asksReason = operation === 'REVERSAL' && !reason;
  // Solo pasa si el envío anterior sí llegó y ahora se escribió otro motivo.
  const alreadyDone = asksReason && hasCode(error, 'IDEMPOTENCY_KEY_REUSED');

  async function retry(typed: string) {
    setError(null);
    try {
      const payment = await confirm(asksReason ? typed.trim() : undefined);
      if (payment) setReceipt(payment);
    } catch (failure) {
      setError(failure);
    }
  }

  if (receipt) return <ReceiptDialog payment={receipt} clientName={clientName} justRegistered onClose={onClose} />;
  return (
    <Dialog open maxWidth="xs" fullWidth aria-labelledby={titleId} onClose={pending ? undefined : onClose}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => retry(values.reason))}
        sx={{ display: 'contents' }}
      >
        <DialogTitle id={titleId}>Reintentar {text.subject(attempt)}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography>
              {clientName ? `${clientName}, préstamo ${loanId}.` : `Préstamo ${loanId}.`} {text.resend}
            </Typography>
            {asksReason && !rejected && (
              <TextInput
                control={control}
                name="reason"
                label="Motivo del reverso"
                required
                autoFocus
                multiline
                minRows={3}
                disabled={pending}
                rules={REASON_RULES}
                helperText="Escriba el mismo motivo. No se guardó en el navegador al recargar la página."
              />
            )}
            {error !== null && (
              <Alert severity={alreadyDone ? 'info' : rejected ? 'error' : 'warning'}>
                {alreadyDone ? (
                  'El reverso ya había quedado registrado con el motivo anterior. Revise el historial de pagos.'
                ) : (
                  <>
                    {rejected && `${text.rejected} `}
                    {paymentErrorMessage(error, operation)}
                  </>
                )}
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={pending} autoFocus={rejected}>
            Cerrar
          </Button>
          {!rejected && (
            <Button type="submit" variant="contained" loading={pending} autoFocus={!asksReason}>
              {text.retry}
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}
