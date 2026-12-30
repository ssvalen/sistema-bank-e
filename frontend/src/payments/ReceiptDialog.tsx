import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import GlobalStyles from '@mui/material/GlobalStyles';
import Stack from '@mui/material/Stack';
import { useEffect, useId, useRef } from 'react';
import type { Payment } from '../api/types';
import { Facts } from '../shared/Facts';
import { formatInstant, formatMoney } from '../shared/format';
import { AllocationTable } from './AllocationTable';

const PRINT_STYLES = (
  <GlobalStyles
    styles={{
      '@media print': {
        '#root, .no-imprimir, .MuiBackdrop-root': { display: 'none !important' },
        '.recibo, .recibo .MuiDialog-container': { position: 'static !important', height: 'auto !important' },
        '.recibo .MuiPaper-root': { boxShadow: 'none', maxHeight: 'none', margin: 0, maxWidth: '100%' },
      },
    }}
  />
);

interface ReceiptDialogProps {
  payment: Payment;
  clientName?: string;
  justRegistered?: boolean;
  onClose: () => void;
}

export function ReceiptDialog({ payment, clientName, justRegistered = false, onClose }: ReceiptDialogProps) {
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => title.current?.focus(), []);

  return (
    <Dialog open maxWidth="sm" fullWidth className="recibo" aria-labelledby={titleId} onClose={onClose}>
      {PRINT_STYLES}
      <DialogTitle id={titleId} ref={title} tabIndex={-1} sx={{ outline: 'none' }}>
        Recibo de pago {payment.id}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          {justRegistered && (
            <Alert severity="success" className="no-imprimir">
              El pago quedó registrado.
            </Alert>
          )}
          <Facts
            items={[
              { label: 'Monto recibido', value: formatMoney(payment.amount) },
              { label: 'Saldo pendiente', value: formatMoney(payment.principalBalanceAfter) },
              { label: 'Fecha', value: formatInstant(payment.paidAt) },
              { label: 'Cajero', value: payment.receivedBy },
              { label: 'Préstamo', value: payment.loanId },
              ...(clientName ? [{ label: 'Cliente', value: clientName }] : []),
            ]}
          />
          <AllocationTable allocations={payment.allocations} />
        </Stack>
      </DialogContent>
      <DialogActions className="no-imprimir">
        <Button onClick={onClose}>Cerrar</Button>
        <Button variant="contained" onClick={() => window.print()}>
          Imprimir recibo
        </Button>
      </DialogActions>
    </Dialog>
  );
}
