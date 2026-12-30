import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { hasCode } from '../api/errors';
import type { LoanDetail, Payment } from '../api/types';
import { prepaymentConditions, settlementBlock } from '../loans/loanOperations';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { formatMoney } from '../shared/format';
import { applyServerErrors, rules } from '../shared/forms';
import { useFocusRecovery } from '../shared/pageTitle';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { AmountInput } from '../shared/TextInput';
import { color } from '../theme';
import { ConfirmPrepaymentStep } from './ConfirmPrepaymentStep';
import { paymentSubtitle } from './paymentText';
import { ReceiptDialog } from './ReceiptDialog';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

/** `blocked` explica por qué el préstamo dejó de admitir el abono. */
export type PrepaymentStep = 'amount' | 'confirm' | 'blocked' | 'receipt';

interface PrepaymentDialogProps {
  loan: LoanDetail;
  clientName?: string;
  step: PrepaymentStep;
  onStep: (step: PrepaymentStep) => void;
  onClose: () => void;
  onSettle: () => void;
  onPay: () => void;
}

/** Abono a capital, con el monto, el efecto en el cronograma y el recibo. */
export function PrepaymentDialog({ loan, clientName, step, onStep, onClose, onSettle, onPay }: PrepaymentDialogProps) {
  const titleId = useId();
  const { attempt, pending, previewPrepayment, confirm, discard, refresh } = usePayment(loan.id);
  const [message, setMessage] = useState<string | null>(null);
  const [exceeds, setExceeds] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const { control, handleSubmit, setError } = useForm<{ amount: string }>({
    defaultValues: { amount: attempt ? toAmountText(attempt.amount) : '' },
  });

  function showRejection(error: unknown) {
    if (hasCode(error, 'PREPAYMENT_NOT_ALLOWED')) {
      // Las condiciones se leen del préstamo actualizado.
      refresh();
      onStep('blocked');
    } else if (hasCode(error, 'PREPAYMENT_EXCEEDS_BALANCE')) {
      setExceeds(true);
      setError(
        'amount',
        { type: 'server', message: 'El abono debe ser menor que el saldo pendiente.' },
        { shouldFocus: true },
      );
    } else {
      setMessage(applyServerErrors(error, setError, { amount: 'amount' }));
    }
  }

  async function onPreview({ amount }: { amount: string }) {
    setMessage(null);
    setExceeds(false);
    try {
      if (await previewPrepayment(parseAmount(amount)!)) onStep('confirm');
    } catch (error) {
      showRejection(error);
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
        showRejection(error);
      } else {
        setMessage(paymentErrorMessage(error, 'PREPAYMENT'));
      }
    }
  }

  // Un intento sin respuesta se conserva y se reintenta desde el aviso general.
  function close() {
    if (attempt && !attempt.unresolved) discard();
    onClose();
  }

  if (receipt) return <ReceiptDialog payment={receipt} clientName={clientName} justRegistered onClose={onClose} />;
  if (step === 'blocked') return <PrepaymentNotAllowed loan={loan} onClose={close} onPay={onPay} />;

  return (
    <SidePanel beside titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !pending && close()}>
      {step === 'confirm' && attempt ? (
        <ConfirmPrepaymentStep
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
            title="Abonar a capital"
            subtitle={paymentSubtitle(loan.id, clientName)}
          />
          <SidePanelBody>
            <AmountInput
              control={control}
              name="amount"
              label="Monto del abono"
              required
              autoFocus
              prominent
              rules={rules(validateAmount)}
              helperText={`Menor que el saldo pendiente, ${formatMoney(loan.principalBalance)}`}
            />
            {message && <Alert severity="error">{message}</Alert>}
            {exceeds && settlementBlock(loan) === null && (
              <Alert severity="info">
                Para pagar todo el saldo use la liquidación, que no cobra el interés de las cuotas siguientes.
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small" onClick={onSettle}>
                    Ir a liquidar
                  </Button>
                </Box>
              </Alert>
            )}
            <OperationComparison />
          </SidePanelBody>
          <SidePanelActions>
            <Button onClick={close} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={pending}>
              Ver el efecto
            </Button>
          </SidePanelActions>
        </Box>
      )}
    </SidePanel>
  );
}

const COMPARISON = [
  { name: 'Pago', effect: 'Paga las cuotas que tocan. El plazo no cambia.' },
  {
    name: 'Abono a capital',
    effect: 'Baja el saldo y quita cuotas del final. No paga ninguna cuota y la próxima se paga igual.',
    current: true,
  },
  { name: 'Liquidación', effect: 'Paga todo hoy y termina el préstamo.' },
];

/** Evita confundir el abono con el pago de una cuota. */
function OperationComparison() {
  return (
    <div>
      <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
        Un abono no es un pago de cuota
      </Typography>
      <Box
        component="dl"
        sx={{
          m: 0,
          '& > div': {
            display: 'grid',
            gridTemplateColumns: '112px minmax(0, 1fr)',
            gap: 1.5,
            px: 1.25,
            py: 1.25,
            borderBottom: `1px solid ${color.gray100}`,
          },
          '& dt': { fontWeight: 600 },
          '& dd': { m: 0 },
        }}
      >
        {COMPARISON.map(({ name, effect, current }) => (
          <Box key={name} sx={current ? { bgcolor: color.sky100 } : { '& dd': { color: 'text.secondary' } }}>
            <dt>{name}</dt>
            <dd>{effect}</dd>
          </Box>
        ))}
      </Box>
    </div>
  );
}

interface NotAllowedProps {
  loan: LoanDetail;
  onClose: () => void;
  onPay: () => void;
}

function PrepaymentNotAllowed({ loan, onClose, onPay }: NotAllowedProps) {
  const titleId = useId();
  const { noOverdue, currentPaid, hasLater } = prepaymentConditions(loan);
  useFocusRecovery();
  const canPay = loan.status === 'ACTIVE' && loan.maxPayable > 0;
  return (
    <Dialog open maxWidth="xs" fullWidth aria-labelledby={titleId} onClose={onClose}>
      <DialogTitle id={titleId}>No se puede abonar a capital</DialogTitle>
      <DialogContent>
        <Typography>
          Mientras usted preparaba el abono, el préstamo cambió. No se registró nada. Para abonar deben cumplirse las
          tres condiciones siguientes.
        </Typography>
        <Box component="ul" sx={{ display: 'grid', gap: 1, m: 0, mt: 1.5, p: 0, listStyle: 'none' }}>
          <Condition met={noOverdue}>No hay cuotas vencidas</Condition>
          <Condition met={currentPaid}>La cuota en curso está pagada</Condition>
          <Condition met={hasLater}>Quedan cuotas después de la cuota en curso</Condition>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} autoFocus>
          Cerrar
        </Button>
        {canPay && (
          <Button variant="contained" onClick={onPay}>
            Registrar pago
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

function Condition({ met, children }: { met: boolean; children: string }) {
  const Icon = met ? Check : Close;
  return (
    <Box
      component="li"
      sx={{ display: 'flex', alignItems: 'center', gap: 1, ...(!met && { color: 'error.main', fontWeight: 600 }) }}
    >
      <Icon titleAccess={met ? 'Se cumple' : 'No se cumple'} sx={{ fontSize: 18 }} />
      {children}
    </Box>
  );
}
