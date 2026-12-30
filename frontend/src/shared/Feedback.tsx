import InboxOutlined from '@mui/icons-material/InboxOutlined';
import type { IconComponent } from './icon';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { errorMessage } from '../api/errors';
import { color } from '../theme';

/** Filas grises que ocupan el lugar de los datos mientras llegan. */
export function Loading({ label, rows = 4 }: { label: string; rows?: number }) {
  return (
    <Box role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <Box
          key={index}
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '2fr 1fr', md: '2fr 1.5fr 2fr 1fr' },
            gap: 3,
            px: 2.25,
            py: 1.75,
            borderBottom: 1,
            borderColor: 'divider',
            '&:last-of-type': { borderBottom: 0 },
            '& > :nth-of-type(n + 3)': { display: { xs: 'none', md: 'block' } },
          }}
        >
          {[82, 64, 90, 55].map((width) => (
            <Skeleton key={width} variant="rounded" height={12} width={`${width - (index % 4) * 7}%`} />
          ))}
        </Box>
      ))}
    </Box>
  );
}

/** Error de una consulta, con la opción de repetirla. */
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Alert severity="error">
      <AlertTitle>No se pudo cargar la información</AlertTitle>
      {errorMessage(error)}
      <Box sx={{ mt: 1 }}>
        <Button variant="outlined" size="small" onClick={onRetry}>
          Reintentar
        </Button>
      </Box>
    </Alert>
  );
}

interface EmptyProps {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  icon?: IconComponent;
  /** `h1` cuando el mensaje ocupa toda la página. */
  heading?: 'h1' | 'h2' | 'h3';
}

/** Explica por qué no hay contenido y qué se puede hacer. */
export function Empty({ title, children, action, icon: Icon = InboxOutlined, heading = 'h2' }: EmptyProps) {
  return (
    <Box sx={{ display: 'grid', justifyItems: 'center', gap: 1, px: 3, py: 6, textAlign: 'center' }}>
      <Icon sx={{ fontSize: 32, color: color.indigo400, mb: 0.5 }} />
      <Typography component={heading} variant={heading} sx={{ overflowWrap: 'anywhere' }}>
        {title}
      </Typography>
      {children && <Typography sx={{ color: 'text.secondary', maxWidth: '52ch' }}>{children}</Typography>}
      {action && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1, mt: 1 }}>{action}</Box>
      )}
    </Box>
  );
}
