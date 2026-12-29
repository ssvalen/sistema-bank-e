import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { LoanDetail } from '../api/types';
import { formatMoney } from '../shared/format';
import { PaymentDialog } from './PaymentDialog';
import { usePayment } from './usePayment';

interface PaymentPanelProps {
  loan: LoanDetail;
  clientName?: string;
}

export function PaymentPanel({ loan, clientName }: PaymentPanelProps) {
  const [open, setOpen] = useState(false);
  const { attempt } = usePayment(loan.id);
  // Un pago propio sin confirmar se resuelve desde el aviso general antes de cobrar otro.
  const canStart = loan.status === 'ACTIVE' && !attempt?.unresolved;

  return (
    <>
      {canStart &&
        (loan.maxPayable > 0 ? (
          <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
            >
              <Typography>
                Hoy se pueden recibir hasta <strong>{formatMoney(loan.maxPayable)}</strong> en efectivo.
              </Typography>
              <Button variant="contained" size="large" onClick={() => setOpen(true)}>
                Registrar pago
              </Button>
            </Stack>
          </Paper>
        ) : (
          <Alert severity="info">
            La cuota en curso ya está pagada. Las cuotas siguientes no se pueden adelantar.
          </Alert>
        ))}
      {open && <PaymentDialog loan={loan} clientName={clientName} onClose={() => setOpen(false)} />}
    </>
  );
}
