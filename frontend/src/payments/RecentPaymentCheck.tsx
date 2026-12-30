import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import { formatInstant, formatMoney } from '../shared/format';
import type { RecentPayments } from './useRecentPayments';

interface RecentPaymentCheckProps {
  recent: RecentPayments;
  accepted: boolean;
  onAccept: (accepted: boolean) => void;
  noun?: 'pago' | 'abono';
}

export function RecentPaymentCheck({ recent, accepted, onAccept, noun = 'pago' }: RecentPaymentCheckProps) {
  if (recent.unavailable) {
    return (
      <Alert severity="warning">
        No se pudo consultar el historial de pagos. Antes de confirmar, asegúrese de que este {noun} no se haya cobrado ya.
      </Alert>
    );
  }
  if (recent.matches.length === 0) return null;
  return (
    <Alert severity="warning">
      <AlertTitle>Este préstamo ya tiene un {noun} reciente del mismo monto</AlertTitle>
      {recent.matches.map(({ id, amount, paidAt, receivedBy }) => (
        <div key={id}>
          Recibo {id} de {formatMoney(amount)}, del {formatInstant(paidAt)}, cobrado por {receivedBy}.
        </div>
      ))}
      <FormControlLabel
        sx={{ mt: 1 }}
        control={<Checkbox checked={accepted} onChange={(event) => onAccept(event.target.checked)} />}
        label={`Confirmo que este es otro ${noun}`}
      />
    </Alert>
  );
}
