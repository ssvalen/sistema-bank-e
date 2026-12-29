import AccountCircle from '@mui/icons-material/AccountCircle';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import { useEffect, useEffectEvent, useState } from 'react';
import { session, type PasswordChange } from '../auth/session';
import { useRedirect } from '../auth/useRedirect';
import { useNotify, type Notification } from '../shared/notifications';

const RESULT: Record<PasswordChange, Notification> = {
  success: { message: 'Su contraseña se cambió.' },
  cancelled: { message: 'Canceló el cambio. Su contraseña sigue siendo la misma.', severity: 'info' },
  error: { message: 'No se pudo cambiar la contraseña. Intente de nuevo.', severity: 'error' },
};

export function UserMenu() {
  const notify = useNotify();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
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

  return (
    <>
      <IconButton
        color="inherit"
        aria-label="Opciones de usuario"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        loading={isPending}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <AccountCircle />
      </IconButton>
      <Menu anchorEl={anchor} open={anchor !== null} onClose={() => setAnchor(null)}>
        <MenuItem
          onClick={() => {
            setAnchor(null);
            redirect();
          }}
        >
          Cambiar contraseña
        </MenuItem>
      </Menu>
    </>
  );
}
