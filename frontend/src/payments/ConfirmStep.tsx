import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { useEffect, useRef, type ReactNode } from 'react';
import { SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import type { PaymentAttempt } from './attemptStore';
import { operationText, paymentSubtitle } from './paymentText';

/** Lo que cada operación recibe para su último paso. */
export interface ConfirmStepControls {
  attempt: PaymentAttempt;
  titleId: string;
  clientName?: string;
  message: string | null;
  pending: boolean;
  onConfirm: () => void;
  onBack: () => void;
  onClose: () => void;
}

interface ConfirmStepProps extends ConfirmStepControls {
  title: string;
  backLabel: string;
  confirmLabel: string;
  /** Comprobación previa al primer envío. */
  check?: ReactNode;
  checking?: boolean;
  blocked?: boolean;
  destructive?: boolean;
  children: ReactNode;
}

/** Último paso de un cobro o un reverso. Sin respuesta del servidor solo permite cerrar o reintentar. */
export function ConfirmStep({
  attempt,
  titleId,
  clientName,
  message,
  pending,
  onConfirm,
  onBack,
  onClose,
  title,
  backLabel,
  confirmLabel,
  check,
  checking = false,
  blocked = false,
  destructive = false,
  children,
}: ConfirmStepProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { unresolved } = attempt;
  const text = operationText(attempt);

  useEffect(() => heading.current?.focus(), []);

  return (
    <>
      <SidePanelHeader
        id={titleId}
        ref={heading}
        title={title}
        subtitle={paymentSubtitle(attempt.loanId, clientName)}
      />
      <SidePanelBody>
        {!unresolved && check}
        {!pending && message && <Alert severity={unresolved ? 'warning' : 'error'}>{message}</Alert>}
        {!pending && unresolved && <Alert severity="info">{text.unknown}</Alert>}
        {children}
      </SidePanelBody>
      <SidePanelActions>
        <Button onClick={unresolved ? onClose : onBack} disabled={pending}>
          {unresolved ? 'Cerrar' : backLabel}
        </Button>
        <Button
          variant="contained"
          color={destructive ? 'error' : 'primary'}
          onClick={onConfirm}
          loading={pending || (!unresolved && checking)}
          disabled={!unresolved && blocked}
        >
          {!pending && (unresolved || message) ? text.retry : confirmLabel}
        </Button>
      </SidePanelActions>
    </>
  );
}
