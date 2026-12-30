import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useId, type ReactNode } from 'react';

interface PanelProps {
  children: ReactNode;
  title?: string;
  /** Nombre accesible cuando no hay título visible. */
  label?: string;
  action?: ReactNode;
  /** Deja margen interior. Las tablas y listas llegan hasta el borde. */
  padded?: boolean;
}

/** Superficie blanca que agrupa una tabla, una lista o un conjunto de datos. */
export function Panel({ children, title, label, action, padded = false }: PanelProps) {
  const titleId = useId();
  return (
    <Paper
      variant="outlined"
      component={title || label ? 'section' : 'div'}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      sx={{ minWidth: 0, overflow: 'clip' }}
    >
      {title && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            minHeight: 52,
            px: { xs: 2, lg: 2.25 },
            py: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography id={titleId} component="h2" variant="h2">
            {title}
          </Typography>
          {action}
        </Box>
      )}
      {padded ? <Box sx={{ px: { xs: 2, lg: 2.25 }, py: 2 }}>{children}</Box> : children}
    </Paper>
  );
}
