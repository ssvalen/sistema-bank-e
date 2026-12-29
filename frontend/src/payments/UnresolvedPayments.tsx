import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { Link } from 'react-router';
import { session } from '../auth/session';
import { useCurrentUser } from '../auth/user';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { formatInstant, formatMoney } from '../shared/format';
import { usePaymentAttempts } from './attempts';
import type { PaymentAttempt } from './attemptStore';
import { RetryPaymentDialog } from './RetryPaymentDialog';
import { usePayment } from './usePayment';

/** Aviso visible en toda la aplicación mientras un pago no tenga un resultado conocido. */
export function UnresolvedPayments() {
  const { canPay } = useCurrentUser();
  const waiting = usePaymentAttempts().filter((attempt) => attempt.unresolved && !attempt.sending);
  const [retrying, setRetrying] = useState<PaymentAttempt | null>(null);
  const sub = session.subject();

  return (
    <>
      {waiting.length > 0 && (
        <Stack spacing={1.5} sx={{ mb: 3 }}>
          {waiting.map((attempt) =>
            attempt.sub === sub && canPay ? (
              <OwnPayment key={attempt.key} attempt={attempt} onRetry={() => setRetrying(attempt)} />
            ) : (
              <Alert key={attempt.key} severity="warning" action={<LoanLink loanId={attempt.loanId} />}>
                Hay un pago por verificar en el préstamo {attempt.loanId}. Revise el historial de pagos antes de volver a
                cobrar.
              </Alert>
            ),
          )}
        </Stack>
      )}
      {retrying && <RetryPaymentDialog attempt={retrying} onClose={() => setRetrying(null)} />}
    </>
  );
}

function LoanLink({ loanId }: { loanId: number }) {
  return (
    <Button component={Link} to={`/prestamos/${loanId}`} color="inherit">
      Ver préstamo
    </Button>
  );
}

function OwnPayment({ attempt, onRetry }: { attempt: PaymentAttempt; onRetry: () => void }) {
  const { discard } = usePayment(attempt.loanId);
  const [discarding, setDiscarding] = useState(false);
  return (
    <Alert severity="warning">
      <AlertTitle>
        Hay un pago de {formatMoney(attempt.amount)} sin confirmar en el préstamo {attempt.loanId}
      </AlertTitle>
      Se envió el {formatInstant(new Date(attempt.sentAt).toISOString())} y el servidor no confirmó el resultado. Puede
      reintentar sin riesgo: si ya quedó registrado, no se cobrará dos veces.
      <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>
        <Button variant="contained" onClick={onRetry}>
          Reintentar pago
        </Button>
        <LoanLink loanId={attempt.loanId} />
        <Button color="inherit" onClick={() => setDiscarding(true)}>
          Descartar intento
        </Button>
      </Stack>
      {discarding && (
        <ConfirmDialog
          title="Descartar intento de pago"
          confirmLabel="Descartar intento"
          onConfirm={discard}
          onClose={() => setDiscarding(false)}
        >
          El pago pudo haber quedado registrado. Revise el historial de pagos antes de cobrar de nuevo: un intento nuevo
          se registrará como otro pago.
        </ConfirmDialog>
      )}
    </Alert>
  );
}
