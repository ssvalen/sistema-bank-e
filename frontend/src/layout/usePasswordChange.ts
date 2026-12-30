import { useEffect, useEffectEvent } from 'react';
import { session, type PasswordChange } from '../auth/session';
import { useRedirect } from '../auth/useRedirect';
import { useNotify, type Notification } from '../shared/notifications';

const RESULT: Record<PasswordChange, Notification> = {
  success: { message: 'Su contraseña se cambió.' },
  cancelled: { message: 'Canceló el cambio. Su contraseña sigue siendo la misma.', severity: 'info' },
  error: { message: 'No se pudo cambiar la contraseña. Intente de nuevo.', severity: 'error' },
};

/** Abre el cambio de contraseña en Keycloak y avisa del resultado al volver. */
export function usePasswordChange() {
  const notify = useNotify();
  const { redirect, isPending, isError } = useRedirect(session.changePassword);

  const showResult = useEffectEvent(() => {
    const result = session.takePasswordChange();
    if (result) notify(RESULT[result]);
  });
  useEffect(() => showResult(), []);

  const showFailure = useEffectEvent(() =>
    notify({
      message: 'El servicio de contraseñas no responde. Espere un momento e intente de nuevo.',
      severity: 'error',
    }),
  );
  useEffect(() => {
    if (isError) showFailure();
  }, [isError]);

  return { changePassword: redirect, isPending };
}
