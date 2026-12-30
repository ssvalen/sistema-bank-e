import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import SwapHoriz from '@mui/icons-material/SwapHoriz';
import Box from '@mui/material/Box';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queries } from '../api/queries';
import type { Application, Assignment } from '../api/types';
import { LoadError, Loading } from '../shared/Feedback';
import { formatInstant } from '../shared/format';
import type { IconComponent } from '../shared/icon';
import { Panel } from '../shared/Panel';
import { color } from '../theme';

/** Quién tuvo la solicitud y por qué cambió de manos, de lo más reciente a lo más antiguo. */
export function AssignmentHistory({ application, fromPortal }: { application: Application; fromPortal: boolean }) {
  const { data, error, refetch } = useQuery(queries.assignments(application.id));
  return (
    <Panel title="Historial de asignaciones" padded>
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <Loading label="Cargando historial" rows={2} />
      ) : data.length === 0 && !fromPortal ? (
        <Box sx={{ color: 'text.secondary' }}>Todavía no se ha asignado a nadie.</Box>
      ) : (
        <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {data.map((assignment) => (
            <Step
              key={`${assignment.assignedAt} ${assignment.assignedTo}`}
              icon={assignment.reason ? SwapHoriz : PersonOutlined}
              title={describe(assignment)}
              reason={assignment.reason}
            >
              {formatInstant(assignment.assignedAt)}
              {assignment.assignedFrom && `, antes la tenía ${assignment.assignedFrom}`}
            </Step>
          ))}
          <Step icon={DescriptionOutlined} title={fromPortal ? 'Recibida por el portal, sin asignar' : 'Solicitud registrada, sin asignar'}>
            {formatInstant(application.createdAt)}
          </Step>
        </Box>
      )}
    </Panel>
  );
}

function describe({ assignedFrom, assignedTo, assignedBy, reason }: Assignment): string {
  if (!reason) return `${assignedTo} la tomó`;
  return `${assignedBy} la ${assignedFrom ? 'reasignó' : 'asignó'} a ${assignedTo}`;
}

interface StepProps {
  icon: IconComponent;
  title: string;
  reason?: string | null;
  children: ReactNode;
}

function Step({ icon: Icon, title, reason, children }: StepProps) {
  return (
    <Box
      component="li"
      sx={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: '18px minmax(0, 1fr)',
        gap: 1.75,
        pb: 2,
        overflowWrap: 'anywhere',
        '&:last-of-type': { pb: 0 },
        '&:not(:last-of-type)::before': {
          content: '""',
          position: 'absolute',
          left: 8,
          top: 24,
          bottom: 2,
          width: '2px',
          bgcolor: color.gray200,
        },
      }}
    >
      <Icon sx={{ fontSize: 18, mt: '1px', color: 'primary.main' }} />
      <div>
        <Box sx={{ fontWeight: 650 }}>{title}</Box>
        <Box sx={{ color: 'text.secondary' }}>{children}</Box>
        {reason && (
          <Box sx={{ mt: 0.75, px: 1.25, py: 0.75, borderRadius: '4px', bgcolor: color.gray50 }}>{reason}</Box>
        )}
      </div>
    </Box>
  );
}
