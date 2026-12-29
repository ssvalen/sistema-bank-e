import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { NotifyContext, type Notification } from '../shared/notifications';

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
          onClose={current?.link ? undefined : () => setOpen(false)}
          action={
            current?.link && (
              <Button
                component={Link}
                to={current.link.to}
                color="inherit"
                size="small"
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
