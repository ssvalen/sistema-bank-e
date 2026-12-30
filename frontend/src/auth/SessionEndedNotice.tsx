import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useAttemptStore, usePaymentAttempts } from '../payments/attempts';
import { formatMoney } from '../shared/format';
import { FullPageMessage } from '../shared/FullPage';
import { session } from './session';
import { useRedirect } from './useRedirect';

export function SessionEndedNotice() {
  const queryClient = useQueryClient();
  const store = useAttemptStore();
  const unresolved = usePaymentAttempts().filter((attempt) => attempt.unresolved);
  const sub = session.subject();

  useEffect(() => {
    document.title = 'Sesión terminada - Gestión de préstamos';
    queryClient.clear();
  }, [queryClient]);

  const login = useRedirect(session.login);

  return (
    <FullPageMessage
      kind="ended"
      title="Su sesión terminó"
      notices={
        <>
          {unresolved.map(({ key, loanId, amount, sub: owner }) => (
            <Alert key={key} severity="error">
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
            <Alert severity="error">
              El servicio de inicio de sesión no responde. Espere un momento e intente de nuevo.
            </Alert>
          )}
        </>
      }
      action={
        <Button variant="contained" autoFocus loading={login.isPending} onClick={login.redirect}>
          Iniciar sesión
        </Button>
      }
    >
      Pudo vencer por inactividad, cerrarse en otra pestaña o perder el acceso. Por seguridad se retiraron los datos de
      la pantalla. Inicie sesión para volver a la misma página.
    </FullPageMessage>
  );
}
