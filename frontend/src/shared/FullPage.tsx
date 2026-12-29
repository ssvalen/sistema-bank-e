import Alert, { type AlertColor } from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

function FullPage({ children }: { children: ReactNode }) {
  return (
    <Stack component="main" spacing={3} sx={{ maxWidth: 560, mx: 'auto', px: 2, pt: { xs: 6, sm: 14 } }}>
      <Typography component="h1" variant="h1">
        Gestión de préstamos
      </Typography>
      {children}
    </Stack>
  );
}

export function FullPageLoading({ label }: { label: string }) {
  return (
    <FullPage>
      <Stack direction="row" spacing={2} role="status" sx={{ alignItems: 'center' }}>
        <CircularProgress size={24} aria-hidden="true" />
        <Typography>{label}</Typography>
      </Stack>
    </FullPage>
  );
}

interface FullPageMessageProps {
  severity: AlertColor;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

export function FullPageMessage({ severity, title, children, action }: FullPageMessageProps) {
  return (
    <FullPage>
      <Alert severity={severity}>
        <AlertTitle>{title}</AlertTitle>
        {children}
      </Alert>
      {action && (
        <Stack direction="row" spacing={2}>
          {action}
        </Stack>
      )}
    </FullPage>
  );
}
