import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import type { LoanDetail } from '../api/types';
import { InstallmentCalendar } from '../loans/InstallmentCalendar';
import { AmountList } from '../shared/AmountList';
import { formatMoney } from '../shared/format';
import { AllocationTable } from './AllocationTable';
import { BalanceChange } from './BalanceChange';
import { ConfirmStep, type ConfirmStepControls } from './ConfirmStep';
import { coveredInstallments } from './paymentText';
import { RecentPaymentCheck } from './RecentPaymentCheck';
import { useRecentPayments } from './useRecentPayments';

/** Último paso antes de cobrar, con el saldo, la distribución y los avisos. */
export function ConfirmPaymentStep({ loan, ...controls }: ConfirmStepControls & { loan: LoanDetail }) {
  const { loanId, amount, preview } = controls.attempt;
  const recent = useRecentPayments(loanId, amount);
  const [accepted, setAccepted] = useState(false);
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  const covered = coveredInstallments(controls.attempt);

  return (
    <ConfirmStep
      {...controls}
      title={`Confirmar pago de ${formatMoney(amount)}`}
      backLabel="Cambiar monto"
      confirmLabel="Confirmar pago"
      check={<RecentPaymentCheck recent={recent} accepted={accepted} onAccept={setAccepted} />}
      checking={recent.checking}
      blocked={!recent.unavailable && recent.matches.length > 0 && !accepted}
    >
      {preview && (
        <>
          <BalanceChange before={covered && loan.principalBalance} after={preview.principalBalanceAfter} />
          <div>
            <AllocationTable allocations={preview.allocations} totals={preview.allocationTotals} />
            <Typography variant="body2" sx={{ mt: 1, color: 'text.secondary' }}>
              Primero se cubre la cuota más antigua. En cada cuota se paga el interés y luego el capital.
            </Typography>
          </div>
        </>
      )}
      <AmountList items={[{ label: 'Efectivo por recibir', value: formatMoney(amount), total: true }]} />
      <Typography>Revise antes de confirmar, porque solo un supervisor puede revertir un pago.</Typography>
      {narrow && covered && (
        <div>
          <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
            Cuotas que cubre este pago
          </Typography>
          <InstallmentCalendar loan={loan} allocations={covered} />
        </div>
      )}
    </ConfirmStep>
  );
}
