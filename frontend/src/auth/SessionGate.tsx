import Button from '@mui/material/Button';
import { use, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AttemptStoreContext } from '../payments/attempts';
import { FullPageLoading, FullPageMessage } from '../shared/FullPage';
import { IdentityUnavailableError, session } from './session';
import { SessionEndedNotice } from './SessionEndedNotice';

type State = 'opening' | 'ready' | 'unavailable' | 'failed';

export function SessionGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>('opening');
  const ended = useSyncExternalStore(session.onEnd, session.hasEnded);

  const store = use(AttemptStoreContext);

  useEffect(() => {
    // La ida a Keycloak conserva lo guardado y el navegador no debe preguntar si se quiere salir.
    store?.leaveForLogin();
    session
      .start()
      .then(
        () => setState('ready'),
        (error: unknown) => setState(error instanceof IdentityUnavailableError ? 'unavailable' : 'failed'),
      )
      .finally(() => store?.stay());
  }, [store]);

  if (ended) return <SessionEndedNotice />;
  if (state === 'ready') return children;
  if (state === 'opening') return <FullPageLoading label="Abriendo el inicio de sesión" />;
  return (
    <FullPageMessage
      kind="error"
      title={
        state === 'unavailable'
          ? 'El servicio de inicio de sesión no responde'
          : 'No se pudo completar el inicio de sesión'
      }
      action={
        <Button variant="contained" onClick={() => window.location.reload()}>
          Reintentar
        </Button>
      }
    >
      {state === 'unavailable'
        ? 'Espere un momento y vuelva a intentarlo. Si el problema continúa, avise a soporte técnico.'
        : 'Intente ingresar de nuevo. Si el problema continúa, avise a soporte técnico.'}
    </FullPageMessage>
  );
}
