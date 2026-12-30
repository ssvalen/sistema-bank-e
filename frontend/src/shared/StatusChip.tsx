import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import RemoveCircleOutlined from '@mui/icons-material/RemoveCircleOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import type { IconComponent } from './icon';
import Box from '@mui/material/Box';
import type { ApplicationStatus, LoanSummary } from '../api/types';
import { color } from '../theme';
import { APPLICATION_STATUS_LABEL, LOAN_STATUS_LABEL, PAYMENT_CONDITION_LABEL } from './labels';

const TONES = {
  neutral: { bgcolor: '#ffffff', borderColor: color.gray300, color: color.gray700 },
  overdue: { bgcolor: color.red600, borderColor: color.red600, color: '#ffffff' },
  good: { bgcolor: color.teal50, borderColor: color.teal600, color: color.teal600 },
  done: { bgcolor: color.indigo600, borderColor: color.indigo600, color: '#ffffff' },
  open: { bgcolor: color.sky100, borderColor: color.indigo400, color: color.indigo700 },
  off: { bgcolor: color.gray100, borderColor: color.gray500, borderStyle: 'dashed', color: color.gray700 },
  warning: { bgcolor: color.amber50, borderColor: color.amber400, color: color.amber800 },
  rejected: { bgcolor: color.red50, borderColor: color.red600, color: color.red700 },
};

interface StatusChipProps {
  tone: keyof typeof TONES;
  label: string;
  icon?: IconComponent;
}

/** Estado con texto e icono, para que no dependa solo del color. */
export function StatusChip({ tone, label, icon: Icon }: StatusChipProps) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.625,
        minHeight: 24,
        px: 1,
        border: 1,
        borderRadius: '4px',
        fontSize: '0.8125rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        ...TONES[tone],
      }}
    >
      {Icon && <Icon sx={{ fontSize: 15 }} />}
      {/* El texto va aparte para poder buscarlo sin el icono. */}
      <span>{label}</span>
    </Box>
  );
}

const APPLICATION_CHIP: Record<ApplicationStatus, Omit<StatusChipProps, 'label'>> = {
  IN_PROCESS: { tone: 'open', icon: ScheduleOutlined },
  APPROVED: { tone: 'good', icon: Check },
  REJECTED: { tone: 'rejected', icon: Close },
};

export function ApplicationStatusChip({ status }: { status: ApplicationStatus }) {
  return <StatusChip {...APPLICATION_CHIP[status]} label={APPLICATION_STATUS_LABEL[status]} />;
}

/** Indica si una solicitud del portal ya tiene un cliente vinculado. */
export function VerificationChip({ verified }: { verified: boolean }) {
  return verified ? (
    <StatusChip tone="good" icon={Check} label="Verificada" />
  ) : (
    <StatusChip tone="warning" icon={PersonOutlined} label="Sin verificar" />
  );
}

export function ProductStatusChip({ active }: { active: boolean }) {
  return active ? (
    <StatusChip tone="good" icon={Check} label="Activo" />
  ) : (
    <StatusChip tone="off" icon={RemoveCircleOutlined} label="Desactivado" />
  );
}

type LoanStatusProps = { loan: Pick<LoanSummary, 'status' | 'paymentCondition'> };

/** Un préstamo activo se resume por su condición de pago y uno pagado, por su estado. */
export function LoanConditionChip({ loan }: LoanStatusProps) {
  if (loan.status === 'PAID_OFF' || !loan.paymentCondition) {
    return loan.status === 'PAID_OFF' ? (
      <StatusChip tone="done" icon={Check} label={LOAN_STATUS_LABEL.PAID_OFF} />
    ) : (
      <StatusChip tone="neutral" label={LOAN_STATUS_LABEL.ACTIVE} />
    );
  }
  const overdue = loan.paymentCondition === 'OVERDUE';
  return (
    <StatusChip
      tone={overdue ? 'overdue' : 'good'}
      icon={overdue ? WarningAmberOutlined : Check}
      label={PAYMENT_CONDITION_LABEL[loan.paymentCondition]}
    />
  );
}

export function LoanStatusChips({ loan }: LoanStatusProps) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', flexWrap: 'wrap', gap: 0.5 }}>
      {loan.status === 'ACTIVE' && loan.paymentCondition && (
        <StatusChip tone="neutral" label={LOAN_STATUS_LABEL.ACTIVE} />
      )}
      <LoanConditionChip loan={loan} />
    </Box>
  );
}
