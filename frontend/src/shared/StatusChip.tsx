import Chip, { type ChipProps } from '@mui/material/Chip';
import type { ApplicationStatus, LoanSummary } from '../api/types';
import { APPLICATION_STATUS_LABEL, LOAN_STATUS_LABEL, PAYMENT_CONDITION_LABEL } from './labels';

const APPLICATION_COLOR: Record<ApplicationStatus, ChipProps['color']> = {
  IN_PROCESS: 'info',
  APPROVED: 'success',
  REJECTED: 'error',
};

export function ApplicationStatusChip({ status }: { status: ApplicationStatus }) {
  return (
    <Chip size="small" variant="outlined" color={APPLICATION_COLOR[status]} label={APPLICATION_STATUS_LABEL[status]} />
  );
}

export function LoanStatusChips({ loan }: { loan: Pick<LoanSummary, 'status' | 'paymentCondition'> }) {
  return (
    <>
      <Chip
        size="small"
        variant="outlined"
        color={loan.status === 'PAID_OFF' ? 'success' : 'default'}
        label={LOAN_STATUS_LABEL[loan.status]}
      />
      {loan.paymentCondition && (
        <Chip
          size="small"
          variant={loan.paymentCondition === 'OVERDUE' ? 'filled' : 'outlined'}
          color={loan.paymentCondition === 'OVERDUE' ? 'error' : 'success'}
          label={PAYMENT_CONDITION_LABEL[loan.paymentCondition]}
        />
      )}
    </>
  );
}
