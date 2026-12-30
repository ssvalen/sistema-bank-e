import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { NotifyContext, type Notification } from '../shared/notifications';
import { color } from '../theme';

/** Muestra un aviso breve al pie de la pantalla. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<Notification | null>(null);
  const [open, setOpen] = useState(false);

  function notify(notification: Notification) {
    setCurrent(notification);
    setOpen(true);
  }

  return (
    <NotifyContext value={notify}>
      {children}
      <Snackbar
        open={open}
        autoHideDuration={8000}
        onClose={(_, reason) => reason !== 'clickaway' && setOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={current?.severity ?? 'success'}
          variant="filled"
          role="status"
          sx={{
            alignItems: 'center',
            bgcolor: current?.severity === 'error' ? color.red700 : color.indigo950,
            boxShadow: '0 16px 44px rgb(15 30 54 / 0.24)',
            fontWeight: 550,
            '& .MuiAlert-action': { pt: 0, alignItems: 'center' },
          }}
          onClose={current?.link ? undefined : () => setOpen(false)}
          action={
            current?.link && (
              <Button
                component={Link}
                to={current.link.to}
                size="small"
                sx={{ color: color.sky200, '&:hover': { bgcolor: 'rgb(255 255 255 / 0.12)' } }}
                onClick={() => setOpen(false)}
              >
                {current.link.label}
              </Button>
            )
          }
        >
          {current?.message}
        </Alert>
      </Snackbar>
    </NotifyContext>
  );
}
