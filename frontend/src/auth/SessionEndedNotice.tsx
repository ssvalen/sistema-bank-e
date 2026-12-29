import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAttemptStore, usePaymentAttempts } from '../payments/attempts';
import { formatMoney } from '../shared/format';
import { FullPageMessage } from '../shared/FullPage';
import { session } from './session';

export function SessionEndedNotice() {
  const queryClient = useQueryClient();
  const store = useAttemptStore();
  const unresolved = usePaymentAttempts().filter((attempt) => attempt.unresolved);
  const sub = session.subject();

  useEffect(() => {
    document.title = 'Sesión terminada - Gestión de préstamos';
    queryClient.clear();
  }, [queryClient]);

  const login = useMutation({ mutationFn: () => session.login(store.leaveForLogin) });

  return (
    <FullPageMessage
      severity="warning"
      title="Su sesión terminó"
      action={
        <Button variant="contained" autoFocus loading={login.isPending} onClick={() => login.mutate()}>
          Iniciar sesión
        </Button>
      }
    >
      Pudo vencer por inactividad, cerrarse en otra pestaña o perder el acceso. Por seguridad se retiraron los datos de la
      pantalla. Inicie sesión para volver a la misma página.
      {unresolved.map(({ key, loanId, amount, sub: owner }) => (
        <Alert key={key} severity="error" sx={{ mt: 2 }}>
          <AlertTitle>
            {owner === sub
              ? `Hay un pago de ${formatMoney(amount)} sin confirmar en el préstamo ${loanId}`
              : `Hay un pago por verificar en el préstamo ${loanId}`}
          </AlertTitle>
          {owner === sub && store.isSaved() && 'Al volver a entrar en esta pestaña podrá reintentarlo sin riesgo. '}
          Revise el historial de pagos del préstamo antes de volver a cobrar.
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
