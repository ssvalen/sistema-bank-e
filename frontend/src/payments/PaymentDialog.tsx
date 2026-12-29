import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { errorMessage, hasCode } from '../api/errors';
import type { LoanDetail, Payment } from '../api/types';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { Facts } from '../shared/Facts';
import { formatMoney } from '../shared/format';
import { applyServerErrors, rules } from '../shared/forms';
import { AmountInput } from '../shared/TextInput';
import { AllocationTable } from './AllocationTable';
import { ReceiptDialog } from './ReceiptDialog';
import { isDefinitiveRejection, usePayment } from './usePayment';

interface PaymentDialogProps {
  loan: LoanDetail;
  clientName?: string;
  onClose: () => void;
}

export function PaymentDialog({ loan, clientName, onClose }: PaymentDialogProps) {
  const titleId = useId();
  const confirmTitle = useRef<HTMLHeadingElement>(null);
  const { attempt, pending, preview, confirm, discard } = usePayment(loan);
  const [step, setStep] = useState<'amount' | 'confirm'>(attempt?.unresolved ? 'confirm' : 'amount');
  const [message, setMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { control, handleSubmit, setError, setValue } = useForm<{ amount: string }>({
    defaultValues: { amount: attempt ? toAmountText(attempt.amount) : '' },
  });

  useEffect(() => {
    if (step === 'confirm') confirmTitle.current?.focus();
  }, [step]);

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
        setMessage(
          hasCode(error, 'VERSION_CONFLICT')
            ? 'El préstamo estaba en uso por otra operación. Reintente el pago en unos segundos.'
            : errorMessage(error),
        );
      }
    }
  }

  // Un intento sin respuesta se conserva para poder reintentarlo con la misma clave.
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
        <>
          <DialogTitle id={titleId} ref={confirmTitle} tabIndex={-1} sx={{ outline: 'none' }}>
            Confirmar pago de {formatMoney(attempt.amount)}
          </DialogTitle>
          <DialogContent>
            <Stack spacing={2.5}>
              <Typography>
                {clientName ? `${clientName}, préstamo ${loan.id}.` : `Préstamo ${loan.id}.`} Un pago confirmado no se
                puede corregir ni anular.
              </Typography>
              <AllocationTable allocations={attempt.preview.allocations} />
              <Facts
                items={[
                  { label: 'Efectivo por recibir', value: formatMoney(attempt.amount) },
                  { label: 'Saldo después del pago', value: formatMoney(attempt.preview.principalBalanceAfter) },
                ]}
              />
              {!pending && message && <Alert severity={attempt.unresolved ? 'warning' : 'error'}>{message}</Alert>}
              {!pending && attempt.unresolved && (
                <Alert severity="info">
                  No se sabe si el pago quedó registrado. Reintentar es seguro: si ya se registró, recibirá el mismo
                  recibo y no se cobrará dos veces.
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            {attempt.unresolved ? (
              <Button onClick={close} disabled={pending}>
                Cerrar
              </Button>
            ) : (
              <Button
                onClick={() => {
                  setMessage(null);
                  setStep('amount');
                }}
                disabled={pending}
              >
                Cambiar monto
              </Button>
            )}
            <Button variant="contained" onClick={() => void onConfirm()} loading={pending}>
              {!pending && (attempt.unresolved || message) ? 'Reintentar pago' : 'Confirmar pago'}
            </Button>
          </DialogActions>
        </>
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
