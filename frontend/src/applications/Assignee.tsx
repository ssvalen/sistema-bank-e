import AssignmentIndOutlined from '@mui/icons-material/AssignmentIndOutlined';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import type { Application } from '../api/types';

/** Persona responsable de una solicitud. */
export function Assignee({ application }: { application: Application }) {
  if (application.assignedToMe) {
    return (
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontWeight: 600 }}>
        <AssignmentIndOutlined sx={{ fontSize: 18, color: 'primary.main' }} />
        Asignada a mí
      </Box>
    );
  }
  return application.assignedTo ?? <Box component="span" sx={{ color: 'text.secondary' }}>Sin asignar</Box>;
}

interface ApplicationLinkProps {
  id: number;
  children?: ReactNode;
}

/** Enlace al detalle. Su nombre siempre incluye el número. */
export function ApplicationLink({ id, children }: ApplicationLinkProps) {
  return (
    <Link
      component={RouterLink}
      to={`/solicitudes/${id}`}
      aria-label={children ? undefined : `Solicitud ${id}`}
      sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}
    >
      {children ?? id}
    </Link>
  );
}
