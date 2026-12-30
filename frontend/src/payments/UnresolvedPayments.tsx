import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { Link } from 'react-router';
import { session } from '../auth/session';
import { useCurrentUser } from '../auth/user';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { formatInstant } from '../shared/format';
import { usePaymentAttempts } from './attempts';
import type { PaymentAttempt } from './attemptStore';
import { operationText, pendingCheckTitle, unresolvedTitle } from './paymentText';
import { RetryPaymentDialog } from './RetryPaymentDialog';
import { usePayment } from './usePayment';

/** Aviso visible en toda la aplicación mientras un cobro o un reverso no tenga un resultado conocido. */
export function UnresolvedPayments() {
  const { canPay, canSupervise } = useCurrentUser();
  const waiting = usePaymentAttempts().filter((attempt) => attempt.unresolved && !attempt.sending);
  const [retrying, setRetrying] = useState<PaymentAttempt | null>(null);
  const sub = session.subject();

  return (
    <>
      {waiting.length > 0 && (
        <Stack spacing={1.5}>
          {waiting.map((attempt) =>
            attempt.sub === sub && (attempt.operation === 'REVERSAL' ? canSupervise : canPay) ? (
              <OwnPayment key={attempt.key} attempt={attempt} onRetry={() => setRetrying(attempt)} />
            ) : (
              <Alert key={attempt.key} severity="warning" action={<LoanLink loanId={attempt.loanId} />}>
                {pendingCheckTitle(attempt)}. Revise el historial de pagos antes de volver a cobrar.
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
  const text = operationText(attempt);
  return (
    <Alert severity="warning">
      <AlertTitle>{unresolvedTitle(attempt)}</AlertTitle>
      Se envió el {formatInstant(new Date(attempt.sentAt).toISOString())} y el servidor no confirmó el resultado.{' '}
      {text.safeRetry}
      <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>
        <Button variant="contained" onClick={onRetry}>
          {text.retry}
        </Button>
        <LoanLink loanId={attempt.loanId} />
        <Button color="inherit" onClick={() => setDiscarding(true)}>
          Descartar intento
        </Button>
      </Stack>
      {discarding && (
        <ConfirmDialog
          title={text.discard}
          confirmLabel="Descartar intento"
          onConfirm={discard}
          onClose={() => setDiscarding(false)}
        >
          {text.discardWarning}
        </ConfirmDialog>
      )}
    </Alert>
  );
}
