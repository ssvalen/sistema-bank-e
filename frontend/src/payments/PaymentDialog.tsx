import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { hasCode } from '../api/errors';
import type { LoanDetail, Payment } from '../api/types';
import { InstallmentCalendar } from '../loans/InstallmentCalendar';
import { AmountList } from '../shared/AmountList';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { formatMoney } from '../shared/format';
import { applyServerErrors, rules } from '../shared/forms';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { AmountInput } from '../shared/TextInput';
import { ConfirmPaymentStep } from './ConfirmPaymentStep';
import { ReceiptDialog } from './ReceiptDialog';
import { paymentSubtitle } from './paymentText';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

export type PaymentStep = 'amount' | 'confirm' | 'receipt';

interface PaymentDialogProps {
  loan: LoanDetail;
  clientName?: string;
  step: PaymentStep;
  onStep: (step: PaymentStep) => void;
  onClose: () => void;
}

/** Cobro en efectivo, con el monto, la confirmación y el recibo. */
export function PaymentDialog({ loan, clientName, step, onStep, onClose }: PaymentDialogProps) {
  const titleId = useId();
  const { attempt, pending, preview, confirm, discard } = usePayment(loan.id);
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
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
      if (await preview(parseAmount(amount)!)) onStep('confirm');
    } catch (error) {
      showAmountError(error);
    }
  }

  async function onConfirm() {
    setMessage(null);
    try {
      const payment = await confirm();
      if (payment) {
        setReceipt(payment);
        onStep('receipt');
      }
    } catch (error) {
      if (isDefinitiveRejection(error)) {
        onStep('amount');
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
    <SidePanel beside titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !pending && close()}>
      {step === 'confirm' && attempt ? (
        <ConfirmPaymentStep
          loan={loan}
          attempt={attempt}
          titleId={titleId}
          clientName={clientName}
          message={message}
          pending={pending}
          onConfirm={() => void onConfirm()}
          onBack={() => {
            setMessage(null);
            onStep('amount');
          }}
          onClose={close}
        />
      ) : (
        <Box component="form" noValidate onSubmit={handleSubmit(onPreview)} sx={{ display: 'contents' }}>
          <SidePanelHeader
            id={titleId}
            title="Registrar pago en efectivo"
            subtitle={paymentSubtitle(loan.id, clientName)}
          />
          <SidePanelBody>
            <AmountInput
              control={control}
              name="amount"
              label="Monto recibido"
              required
              autoFocus
              prominent
              rules={rules(validateAmount)}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 1 }}>
              {loan.dueToday > 0 && (
                <QuickAmount
                  label="Usar exigible hoy"
                  amount={loan.dueToday}
                  onClick={() => setValue('amount', toAmountText(loan.dueToday), { shouldValidate: true })}
                />
              )}
              <QuickAmount
                label="Usar máximo"
                amount={loan.maxPayable}
                onClick={() => setValue('amount', toAmountText(loan.maxPayable), { shouldValidate: true })}
              />
            </Box>
            {message && <Alert severity="error">{message}</Alert>}
            <AmountList
              items={[
                { label: 'Importe vencido', value: formatMoney(loan.overdueAmount) },
                { label: 'Exigible hoy', value: formatMoney(loan.dueToday) },
                { label: 'Máximo aceptado', value: formatMoney(loan.maxPayable) },
              ]}
            />
            {/* En pantallas anchas el calendario ya se ve al lado. */}
            {narrow && (
              <div>
                <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
                  Calendario de cuotas
                </Typography>
                <InstallmentCalendar loan={loan} />
              </div>
            )}
          </SidePanelBody>
          <SidePanelActions>
            <Button onClick={close} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={pending}>
              Previsualizar pago
            </Button>
          </SidePanelActions>
        </Box>
      )}
    </SidePanel>
  );
}

function QuickAmount({ label, amount, onClick }: { label: string; amount: number; onClick: () => void }) {
  return (
    <Button
      variant="outlined"
      onClick={onClick}
      sx={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '0 8px', minHeight: 44 }}
    >
      {label} <b>{formatMoney(amount)}</b>
    </Button>
  );
}
