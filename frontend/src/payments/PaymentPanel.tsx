import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import type { LoanDetail } from '../api/types';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { formatMoney } from '../shared/format';
import { PaymentDialog } from './PaymentDialog';
import { usePayment } from './usePayment';

interface PaymentPanelProps {
  loan: LoanDetail;
  clientName?: string;
}

export function PaymentPanel({ loan, clientName }: PaymentPanelProps) {
  const [open, setOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const { attempt, discard } = usePayment(loan);
  const unresolved = attempt?.unresolved && !open ? attempt : undefined;

  return (
    <>
      {unresolved ? (
        <Alert severity="warning">
          <AlertTitle>Hay un pago de {formatMoney(unresolved.amount)} sin confirmar</AlertTitle>
          El servidor no confirmó el resultado. Puede reintentar sin riesgo: si el pago ya quedó registrado, no se
          cobrará dos veces.
          <Stack direction="row" spacing={1.5} sx={{ mt: 1.5 }}>
            <Button variant="contained" onClick={() => setOpen(true)}>
              Reintentar pago
            </Button>
            <Button color="inherit" onClick={() => setDiscarding(true)}>
              Descartar intento
            </Button>
          </Stack>
        </Alert>
      ) : loan.status === 'PAID_OFF' ? null : loan.maxPayable > 0 ? (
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
      )}
      {open && <PaymentDialog loan={loan} clientName={clientName} onClose={() => setOpen(false)} />}
      {discarding && (
        <ConfirmDialog
          title="Descartar intento de pago"
          confirmLabel="Descartar intento"
          onConfirm={() => {
            discard();
            setDiscarding(false);
          }}
          onClose={() => setDiscarding(false)}
        >
          El pago pudo haber quedado registrado. Revise el historial de pagos antes de cobrar de nuevo: un intento
          nuevo se registrará como otro pago.
        </ConfirmDialog>
      )}
    </>
  );
}
