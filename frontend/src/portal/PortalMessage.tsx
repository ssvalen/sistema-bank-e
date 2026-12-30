import ErrorOutlined from '@mui/icons-material/ErrorOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import type { ReactNode } from 'react';
import type { IconComponent } from '../shared/icon';
import { PortalHeading } from './PortalHeading';

interface PortalMessageProps {
  icon: IconComponent;
  title: string;
  children: ReactNode;
  action: ReactNode;
}

/** Aviso que ocupa toda la pantalla del portal. */
export function PortalMessage({ icon: Icon, title, children, action }: PortalMessageProps) {
  return (
    <Box sx={{ display: 'grid', gap: 2, justifyItems: 'start', maxWidth: 600, mx: 'auto', pt: { md: 2 } }}>
      <Icon sx={{ fontSize: 32, color: 'primary.main' }} />
      <PortalHeading title={title}>{children}</PortalHeading>
      <Box sx={{ mt: 1 }}>{action}</Box>
    </Box>
  );
}

/** Error que impide mostrar el portal. */
export function PortalError() {
  return (
    <Box component="main" sx={{ p: 3 }}>
      <PortalMessage
        icon={ErrorOutlined}
        title="Ocurrió un error inesperado"
        action={
          <Button variant="contained" onClick={() => window.location.reload()}>
            Recargar página
          </Button>
        }
      >
        La pantalla no pudo mostrarse. Si ya envió una solicitud, puede consultar su estado con el código.
      </PortalMessage>
    </Box>
  );
}
