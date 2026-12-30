import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { hasCode } from '../api/errors';
import type { LoanDetail, Payment } from '../api/types';
import { installmentRange } from '../loans/installments';
import { AmountList } from '../shared/AmountList';
import { formatInstant, formatMoney } from '../shared/format';
import { applyServerErrors } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { useFocusRecovery } from '../shared/pageTitle';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { TextInput } from '../shared/TextInput';
import { BalanceChange } from './BalanceChange';
import { ConfirmStep } from './ConfirmStep';
import { KIND_LABEL, paymentSubtitle } from './paymentText';
import { REASON_RULES } from './reversalReason';
import { balanceAfterReversal, lastValidPayment, reversalEffect } from './reversals';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

interface ReversalDialogProps {
  loan: LoanDetail;
  payment: Payment;
  payments: Payment[];
  clientName?: string;
  onClose: () => void;
}

/** Reverso del último pago vigente, con motivo y confirmación. No se puede deshacer. */
export function ReversalDialog({ loan, payment, payments, clientName, onClose }: ReversalDialogProps) {
  const titleId = useId();
  const notify = useNotify();
  const { attempt, pending, prepareReversal, confirm, discard } = usePayment(loan.id);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<'PAYMENT_ALREADY_REVERSED' | 'NOT_LAST_PAYMENT' | null>(null);
  const { control, handleSubmit, setError } = useForm({ defaultValues: { reason: '' } });
  const balanceAfter = balanceAfterReversal(payment, payments, loan);
  const effect = reversalEffect(payment, loan);

  async function onConfirm() {
    setMessage(null);
    try {
      const reversed = await confirm();
      if (!reversed) return;
      onClose();
      notify({
        message: reversed.reversal
          ? `Pago revertido. El saldo volvió a ${formatMoney(reversed.reversal.principalBalanceAfter)}.`
          : 'Pago revertido.',
      });
    } catch (error) {
      if (hasCode(error, 'PAYMENT_ALREADY_REVERSED')) setConflict('PAYMENT_ALREADY_REVERSED');
      else if (hasCode(error, 'NOT_LAST_PAYMENT')) setConflict('NOT_LAST_PAYMENT');
      else if (isDefinitiveRejection(error)) {
        setConfirming(false);
        setMessage(applyServerErrors(error, setError, { reason: 'reason' }));
      } else setMessage(paymentErrorMessage(error, 'REVERSAL'));
    }
  }

  // Un intento sin respuesta se conserva y se reintenta desde el aviso general.
  function close() {
    if (attempt && !attempt.unresolved) discard();
    onClose();
  }

  if (conflict) {
    return (
      <ReversalConflict
        paymentId={payment.id}
        alreadyReversed={conflict === 'PAYMENT_ALREADY_REVERSED'}
        last={lastValidPayment(payments)}
        onClose={close}
      />
    );
  }

  return (
    <SidePanel titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !pending && close()}>
      {confirming && attempt ? (
        <ConfirmStep
          attempt={attempt}
          titleId={titleId}
          clientName={clientName}
          message={message}
          pending={pending}
          onConfirm={() => void onConfirm()}
          onBack={() => {
            setMessage(null);
            setConfirming(false);
          }}
          onClose={close}
          title={`Confirmar reverso de ${formatMoney(payment.amount)}`}
          backLabel="Volver"
          confirmLabel="Revertir pago"
          destructive
        >
          <BalanceChange
            before={attempt.unresolved && !attempt.sending ? undefined : loan.principalBalance}
            after={balanceAfter}
            afterLabel="Saldo después del reverso"
          />
          <AmountList
            items={[
              { label: 'Recibo', value: payment.id },
              { label: 'Motivo', value: attempt.reason },
            ]}
          />
          <Typography>
            {effect} El pago original no se borra y queda en el historial como revertido.
          </Typography>
          <Typography>
            <b>Un reverso no se puede deshacer.</b> Si el cobro era correcto, habrá que registrar un pago nuevo.
          </Typography>
        </ConfirmStep>
      ) : (
        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit(({ reason }) => {
            setMessage(null);
            prepareReversal(payment, reason.trim());
            setConfirming(true);
          })}
          sx={{ display: 'contents' }}
        >
          <SidePanelHeader
            id={titleId}
            title={`Revertir recibo ${payment.id}`}
            subtitle={paymentSubtitle(loan.id, clientName)}
          />
          <SidePanelBody>
            {message && <Alert severity="error">{message}</Alert>}
            <AmountList
              items={[
                { label: 'Recibo', value: payment.id },
                { label: 'Tipo', value: KIND_LABEL[payment.kind] },
                { label: 'Monto', value: formatMoney(payment.amount) },
                { label: 'Registrado', value: `${formatInstant(payment.paidAt)}, ${payment.receivedBy}` },
                ...(payment.allocations.length > 0
                  ? [
                      {
                        label: payment.allocations.length === 1 ? 'Cuota' : 'Cuotas',
                        value: installmentRange(payment.allocations),
                      },
                    ]
                  : []),
              ]}
            />
            <div>
              <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
                Qué cambia
              </Typography>
              <BalanceChange
                before={loan.principalBalance}
                after={balanceAfter}
                afterLabel="Saldo después del reverso"
              />
              <Typography sx={{ mt: 1.25 }}>{effect}</Typography>
            </div>
            <TextInput
              control={control}
              name="reason"
              label="Motivo del reverso"
              required
              autoFocus
              multiline
              minRows={3}
              rules={REASON_RULES}
              helperText="Obligatorio. Queda en el historial con su nombre"
            />
          </SidePanelBody>
          <SidePanelActions>
            <Button onClick={close}>Cancelar</Button>
            <Button type="submit" variant="contained" color="error">
              Continuar
            </Button>
          </SidePanelActions>
        </Box>
      )}
    </SidePanel>
  );
}

interface ReversalConflictProps {
  paymentId: number;
  alreadyReversed: boolean;
  last?: Payment;
  onClose: () => void;
}

/** Otra persona se adelantó y el historial ya se volvió a pedir. */
function ReversalConflict({ paymentId, alreadyReversed, last, onClose }: ReversalConflictProps) {
  const titleId = useId();
  useFocusRecovery();
  return (
    <Dialog open maxWidth="xs" fullWidth aria-labelledby={titleId} onClose={onClose}>
      <DialogTitle id={titleId}>No se puede revertir</DialogTitle>
      <DialogContent>
        <Stack spacing={1.5}>
          <Typography sx={{ fontWeight: 600 }}>
            {alreadyReversed
              ? `El recibo ${paymentId} ya fue revertido.`
              : `El recibo ${paymentId} ya no es el último pago del préstamo.`}
          </Typography>
          <Typography>
            {alreadyReversed
              ? 'Otra persona lo revirtió mientras usted lo revisaba. No se hizo ningún cambio.'
              : `${
                  last && last.id > paymentId
                    ? `Se registró después el recibo ${last.id}. Primero hay que revertir ese pago.`
                    : 'Primero hay que revertir el pago que se registró después.'
                } No se hizo ningún cambio.`}
          </Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose} autoFocus>
          Ver historial actualizado
        </Button>
      </DialogActions>
    </Dialog>
  );
}
