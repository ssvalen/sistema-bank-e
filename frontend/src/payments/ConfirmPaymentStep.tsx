import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState } from 'react';
import { Facts } from '../shared/Facts';
import { formatMoney } from '../shared/format';
import { AllocationTable } from './AllocationTable';
import type { PaymentAttempt } from './attemptStore';
import { RecentPaymentCheck } from './RecentPaymentCheck';
import { useRecentPayments } from './useRecentPayments';

interface ConfirmPaymentStepProps {
  attempt: PaymentAttempt;
  titleId: string;
  clientName?: string;
  message: string | null;
  pending: boolean;
  onConfirm: () => void;
  onChangeAmount: () => void;
  onClose: () => void;
}

export function ConfirmPaymentStep({
  attempt,
  titleId,
  clientName,
  message,
  pending,
  onConfirm,
  onChangeAmount,
  onClose,
}: ConfirmPaymentStepProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const recent = useRecentPayments(attempt.loanId, attempt.amount);
  const [accepted, setAccepted] = useState(false);
  const { loanId, amount, preview, unresolved } = attempt;
  const needsAcceptance = !unresolved && !recent.unavailable && recent.matches.length > 0;

  useEffect(() => title.current?.focus(), []);

  return (
    <>
      <DialogTitle id={titleId} ref={title} tabIndex={-1} sx={{ outline: 'none' }}>
        Confirmar pago de {formatMoney(amount)}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          <Typography>
            {clientName ? `${clientName}, préstamo ${loanId}.` : `Préstamo ${loanId}.`} Un pago confirmado no se puede
            corregir ni anular.
          </Typography>
          {preview && (
            <>
              <AllocationTable allocations={preview.allocations} />
              <Facts
                items={[
                  { label: 'Efectivo por recibir', value: formatMoney(amount) },
                  { label: 'Saldo después del pago', value: formatMoney(preview.principalBalanceAfter) },
                ]}
              />
            </>
          )}
          {!unresolved && <RecentPaymentCheck recent={recent} accepted={accepted} onAccept={setAccepted} />}
          {!pending && message && <Alert severity={unresolved ? 'warning' : 'error'}>{message}</Alert>}
          {!pending && unresolved && (
            <Alert severity="info">
              No se sabe si el pago quedó registrado. Reintentar es seguro: si ya se registró, recibirá el mismo recibo y
              no se cobrará dos veces.
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        {unresolved ? (
          <Button onClick={onClose} disabled={pending}>
            Cerrar
          </Button>
        ) : (
          <Button onClick={onChangeAmount} disabled={pending}>
            Cambiar monto
          </Button>
        )}
        <Button
          variant="contained"
          onClick={onConfirm}
          loading={pending || (!unresolved && recent.checking)}
          disabled={needsAcceptance && !accepted}
        >
          {!pending && (unresolved || message) ? 'Reintentar pago' : 'Confirmar pago'}
        </Button>
      </DialogActions>
    </>
  );
}
