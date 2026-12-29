import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { usePaymentAttempts } from '../payments/attempts';
import { formatMoney } from '../shared/format';
import { FullPageMessage } from '../shared/FullPage';
import { session } from './session';

export function SessionEndedNotice() {
  const queryClient = useQueryClient();
  const { byLoan, set } = usePaymentAttempts();
  const unresolved = Object.entries(byLoan).filter(([, attempt]) => attempt.unresolved);

  useEffect(() => {
    document.title = 'Sesión vencida - Gestión de préstamos';
    queryClient.clear();
  }, [queryClient]);

  // El aviso ya informó del pago: al salir por este botón sobra la advertencia del navegador.
  const login = useMutation({
    mutationFn: () =>
      session.login(() => flushSync(() => unresolved.forEach(([loanId]) => set(Number(loanId), null)))),
  });

  return (
    <FullPageMessage
      severity="warning"
      title="Su sesión venció"
      action={
        <Button variant="contained" autoFocus loading={login.isPending} onClick={() => login.mutate()}>
          Iniciar sesión
        </Button>
      }
    >
      Por seguridad se retiraron los datos de la pantalla. Inicie sesión para volver a la misma página.
      {unresolved.map(([loanId, { amount }]) => (
        <Alert key={loanId} severity="error" sx={{ mt: 2 }}>
          <AlertTitle>
            Hay un pago sin confirmar de {formatMoney(amount)} en el préstamo {loanId}
          </AlertTitle>
          Pudo haber quedado registrado. Revise el historial de pagos del préstamo antes de volver a cobrar.
        </Alert>
      ))}
      {login.isError && (
        <Alert severity="error" sx={{ mt: 2 }}>
          El servicio de inicio de sesión no responde. Espere un momento e intente de nuevo.
        </Alert>
      )}
    </FullPageMessage>
  );
}
