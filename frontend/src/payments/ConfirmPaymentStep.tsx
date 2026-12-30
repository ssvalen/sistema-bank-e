import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useEffect, useRef, useState } from 'react';
import type { LoanDetail } from '../api/types';
import { InstallmentCalendar } from '../loans/InstallmentCalendar';
import { AmountList } from '../shared/AmountList';
import { formatMoney } from '../shared/format';
import { SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { color } from '../theme';
import { AllocationTable } from './AllocationTable';
import type { PaymentAttempt } from './attemptStore';
import { coveredInstallments, paymentSubtitle } from './paymentText';
import { RecentPaymentCheck } from './RecentPaymentCheck';
import { useRecentPayments } from './useRecentPayments';

interface ConfirmPaymentStepProps {
  loan: LoanDetail;
  attempt: PaymentAttempt;
  titleId: string;
  clientName?: string;
  message: string | null;
  pending: boolean;
  onConfirm: () => void;
  onChangeAmount: () => void;
  onClose: () => void;
}

/** Último paso antes de cobrar: saldo, distribución y avisos. */
export function ConfirmPaymentStep({
  loan,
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
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  const covered = coveredInstallments(attempt);
  const needsAcceptance = !unresolved && !recent.unavailable && recent.matches.length > 0;

  useEffect(() => title.current?.focus(), []);

  return (
    <>
      <SidePanelHeader
        id={titleId}
        ref={title}
        title={`Confirmar pago de ${formatMoney(amount)}`}
        subtitle={paymentSubtitle(loanId, clientName)}
      />
      <SidePanelBody>
        {!unresolved && <RecentPaymentCheck recent={recent} accepted={accepted} onAccept={setAccepted} />}
        {!pending && message && <Alert severity={unresolved ? 'warning' : 'error'}>{message}</Alert>}
        {!pending && unresolved && (
          <Alert severity="info">
            No se sabe si el pago quedó registrado. Reintentar es seguro: si ya se registró, recibirá el mismo recibo y
            no se cobrará dos veces.
          </Alert>
        )}
        {preview && (
          <>
            <BalanceChange before={covered && loan.principalBalance} after={preview.principalBalanceAfter} />
            <div>
              <AllocationTable allocations={preview.allocations} totals={preview.allocationTotals} />
              <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
                Primero la cuota más antigua; en cada una, el interés y luego el capital.
              </Typography>
            </div>
          </>
        )}
        <AmountList items={[{ label: 'Efectivo por recibir', value: formatMoney(amount), total: true }]} />
        <Typography>Revise antes de confirmar: solo un supervisor puede revertir un pago.</Typography>
        {narrow && covered && (
          <div>
            <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
              Cuotas que cubre este pago
            </Typography>
            <InstallmentCalendar loan={loan} allocations={covered} />
          </div>
        )}
      </SidePanelBody>
      <SidePanelActions>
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
      </SidePanelActions>
    </>
  );
}

/** Saldo antes y después del pago. El anterior se omite si el pago pudo haberse aplicado ya. */
function BalanceChange({ before, after }: { before?: number; after: number }) {
  return (
    <Box
      component="dl"
      sx={{
        display: 'grid',
        gridTemplateColumns: before === undefined ? '1fr' : '1fr 1fr',
        m: 0,
        border: `1px solid ${color.gray300}`,
        borderRadius: '6px',
        overflow: 'hidden',
        '& > div': { px: 1.75, py: 1.25 },
        '& > div:last-of-type': { bgcolor: color.sky100 },
        '& dt': { color: 'text.secondary', fontSize: '0.8125rem' },
        '& dd': { m: 0, fontSize: '1.125rem', fontWeight: 650 },
      }}
    >
      {before !== undefined && (
        <div>
          <dt>Saldo pendiente</dt>
          <dd>{formatMoney(before)}</dd>
        </div>
      )}
      <div>
        <dt>Saldo después del pago</dt>
        <dd>{formatMoney(after)}</dd>
      </div>
    </Box>
  );
}
