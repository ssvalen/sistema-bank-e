import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { hasCode } from '../api/errors';
import type { LoanDetail, Payment } from '../api/types';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { Facts } from '../shared/Facts';
import { formatMoney } from '../shared/format';
import { applyServerErrors, rules } from '../shared/forms';
import { AmountInput } from '../shared/TextInput';
import { ConfirmPaymentStep } from './ConfirmPaymentStep';
import { ReceiptDialog } from './ReceiptDialog';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

interface PaymentDialogProps {
  loan: LoanDetail;
  clientName?: string;
  onClose: () => void;
}

export function PaymentDialog({ loan, clientName, onClose }: PaymentDialogProps) {
  const titleId = useId();
  const { attempt, pending, preview, confirm, discard } = usePayment(loan.id);
  const [step, setStep] = useState<'amount' | 'confirm'>('amount');
  const [message, setMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { control, handleSubmit, setError, setValue } = useForm<{ amount: string }>({
    defaultValues: { amount: attempt ? toAmountText(attempt.amount) : '' },
  });

  function showAmountError(error: unknown) {
    if (hasCode(error, 'PAYMENT_EXCEEDS_MAXIMUM')) {
      setError(
        'amount',
        { type: 'server', message: 'El monto supera el máximo aceptado. Cobre el máximo o un monto menor.' },
        { shouldFocus: true },
      );
    } else {
      setMessage(applyServerErrors(error, setError, { amount: 'amount' }));
    }
  }

  async function onPreview({ amount }: { amount: string }) {
    setMessage(null);
    try {
      if (await preview(parseAmount(amount)!)) setStep('confirm');
    } catch (error) {
      showAmountError(error);
    }
  }

  async function onConfirm() {
    setMessage(null);
    try {
      const payment = await confirm();
      if (payment) setReceipt(payment);
    } catch (error) {
      if (isDefinitiveRejection(error)) {
        setStep('amount');
        showAmountError(error);
      } else {
        setMessage(paymentErrorMessage(error));
      }
    }
  }

  // Un intento sin respuesta se conserva y se reintenta desde el aviso general.
  function close() {
    if (attempt && !attempt.unresolved) discard();
    onClose();
  }

  if (receipt) return <ReceiptDialog payment={receipt} clientName={clientName} justRegistered onClose={onClose} />;

  return (
    <Dialog
      open
      maxWidth="sm"
      fullWidth
      aria-labelledby={titleId}
      onClose={(_, reason) => reason === 'escapeKeyDown' && !pending && close()}
    >
      {step === 'confirm' && attempt ? (
        <ConfirmPaymentStep
          attempt={attempt}
          titleId={titleId}
          clientName={clientName}
          message={message}
          pending={pending}
          onConfirm={() => void onConfirm()}
          onChangeAmount={() => {
            setMessage(null);
            setStep('amount');
          }}
          onClose={close}
        />
      ) : (
        <Box component="form" noValidate onSubmit={handleSubmit(onPreview)} sx={{ display: 'contents' }}>
          <DialogTitle id={titleId}>Registrar pago en efectivo</DialogTitle>
          <DialogContent>
            <Stack spacing={2.5}>
              <Facts
                items={[
                  { label: 'Importe vencido', value: formatMoney(loan.overdueAmount) },
                  { label: 'Exigible hoy', value: formatMoney(loan.dueToday) },
                  { label: 'Máximo aceptado', value: formatMoney(loan.maxPayable) },
                ]}
              />
              <AmountInput
                control={control}
                name="amount"
                label="Monto recibido"
                required
                autoFocus
                rules={rules(validateAmount)}
              />
              <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {loan.dueToday > 0 && (
                  <Button
                    variant="outlined"
                    onClick={() => setValue('amount', toAmountText(loan.dueToday), { shouldValidate: true })}
                  >
                    Usar exigible hoy
                  </Button>
                )}
                <Button
                  variant="outlined"
                  onClick={() => setValue('amount', toAmountText(loan.maxPayable), { shouldValidate: true })}
                >
                  Usar máximo
                </Button>
              </Stack>
              {message && <Alert severity="error">{message}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={close} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={pending}>
              Previsualizar pago
            </Button>
          </DialogActions>
        </Box>
      )}
    </Dialog>
  );
}
