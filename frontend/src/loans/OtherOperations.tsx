import LockOutlined from '@mui/icons-material/LockOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { LoanDetail } from '../api/types';
import { Panel } from '../shared/Panel';
import { prepaymentBlock, settlementBlock } from './loanOperations';

export type OtherOperation = 'PREPAYMENT' | 'SETTLEMENT';

interface OtherOperationsProps {
  loan: LoanDetail;
  /** Operación abierta. Su botón se conserva para devolverle el foco al cerrar. */
  open: OtherOperation | null;
  /** Hay una operación sin respuesta en este préstamo. */
  unresolved: boolean;
  onStart: (operation: OtherOperation) => void;
}

/** Abono y liquidación. Si no se permiten, el motivo ocupa el lugar del botón. */
export function OtherOperations({ loan, open, unresolved, onStart }: OtherOperationsProps) {
  const waiting = unresolved ? 'Hay una operación sin confirmar en este préstamo. Resuélvala primero.' : null;
  return (
    <Panel title="Otras operaciones" padded>
      <Box sx={{ display: 'grid', gap: 2.25 }}>
        <Option
          title="Abonar a capital"
          description="Baja el saldo y acorta el plazo. No paga ninguna cuota."
          block={open === 'PREPAYMENT' ? null : (waiting ?? prepaymentBlock(loan))}
          onStart={() => onStart('PREPAYMENT')}
        />
        <Option
          title="Liquidar préstamo"
          description="Paga todo hoy, sin el interés de las cuotas siguientes."
          block={open === 'SETTLEMENT' ? null : (waiting ?? settlementBlock(loan))}
          onStart={() => onStart('SETTLEMENT')}
        />
      </Box>
    </Panel>
  );
}

interface OptionProps {
  title: string;
  description: string;
  block: string | null;
  onStart: () => void;
}

function Option({ title, description, block, onStart }: OptionProps) {
  return (
    <div>
      <Typography component="h3" variant="h3">
        {title}
      </Typography>
      <Typography sx={{ mt: 0.25, color: 'text.secondary' }}>{description}</Typography>
      {block ? (
        <Box component="p" sx={{ display: 'flex', gap: 1, m: 0, mt: 1 }}>
          <LockOutlined aria-hidden="true" sx={{ mt: '2px', fontSize: 16, color: 'text.secondary' }} />
          {block}
        </Box>
      ) : (
        <Button variant="outlined" onClick={onStart} sx={{ mt: 1 }}>
          {title}
        </Button>
      )}
    </div>
  );
}
