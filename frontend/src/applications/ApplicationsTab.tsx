import Add from '@mui/icons-material/Add';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { Application, ApplicationStatus, Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NoPermission } from '../layout/MessagePages';
import { Facts } from '../shared/Facts';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatInstant, formatMoney, formatMonths } from '../shared/format';
import { APPLICATION_STATUS_LABEL } from '../shared/labels';
import { Panel } from '../shared/Panel';
import { ApplicationStatusChip } from '../shared/StatusChip';
import { ApplicationFormDialog } from './ApplicationFormDialog';
import { DecisionDialog, type Decision } from './DecisionDialog';

export function ApplicationsTab() {
  const { canManage } = useCurrentUser();
  const client = useOutletContext<Client>();
  return canManage ? <Applications clientId={client.id} /> : <NoPermission />;
}

type Filter = ApplicationStatus | 'ALL';

const EMPTY_TITLE: Record<Filter, string> = {
  IN_PROCESS: 'No hay solicitudes en proceso',
  APPROVED: 'No hay solicitudes aprobadas',
  REJECTED: 'No hay solicitudes rechazadas',
  ALL: 'Este cliente no tiene solicitudes',
};

function Applications({ clientId }: { clientId: number }) {
  const [filter, setFilter] = useState<Filter>('IN_PROCESS');
  const [creating, setCreating] = useState(false);
  const [deciding, setDeciding] = useState<{ application: Application; decision: Decision } | null>(null);
  const { data, error, refetch } = useQuery(queries.applications(clientId, filter === 'ALL' ? undefined : filter));

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <TextField
          select
          size="small"
          label="Estado"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
          sx={{ minWidth: 200 }}
        >
          {Object.entries(APPLICATION_STATUS_LABEL).map(([value, label]) => (
            <MenuItem key={value} value={value}>
              {label}
            </MenuItem>
          ))}
          <MenuItem value="ALL">Todas</MenuItem>
        </TextField>
        <Button variant="contained" startIcon={<Add />} onClick={() => setCreating(true)}>
          Nueva solicitud
        </Button>
      </Stack>
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : !data ? (
        <Panel>
          <Loading label="Cargando solicitudes" />
        </Panel>
      ) : data.length === 0 ? (
        <Panel>
          <Empty title={EMPTY_TITLE[filter]}>
            {filter === 'ALL' ? undefined : 'Cambie el filtro de estado para ver las demás.'}
          </Empty>
        </Panel>
      ) : (
        <Stack component="ul" aria-label="Solicitudes" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {data.map((application) => (
            <li key={application.id}>
              <ApplicationCard
                application={application}
                onDecide={(decision) => setDeciding({ application, decision })}
              />
            </li>
          ))}
        </Stack>
      )}
      {creating && (
        <ApplicationFormDialog
          clientId={clientId}
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            setFilter('IN_PROCESS');
          }}
        />
      )}
      {deciding && <DecisionDialog {...deciding} onClose={() => setDeciding(null)} />}
    </Stack>
  );
}

interface ApplicationCardProps {
  application: Application;
  onDecide: (decision: Decision) => void;
}

function ApplicationCard({ application, onDecide }: ApplicationCardProps) {
  const inProcess = application.status === 'IN_PROCESS';
  return (
    <Paper component="article" variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography component="h2" variant="h2">
            {formatMoney(application.requestedAmount)} a {formatMonths(application.requestedTerm)}
          </Typography>
          <ApplicationStatusChip status={application.status} />
        </Stack>
        <Typography variant="body2" color="textSecondary">
          Solicitud {application.id}, registrada el {formatInstant(application.createdAt)}
        </Typography>
        <Facts
          items={[
            { label: 'Destino del crédito', value: application.purpose },
            { label: 'Ocupación', value: application.occupation },
            { label: 'Ingreso mensual', value: formatMoney(application.monthlyIncome) },
            ...(application.notes ? [{ label: 'Observaciones', value: application.notes, wide: true }] : []),
            ...(application.decidedBy ? [{ label: 'Decidió', value: application.decidedBy }] : []),
            ...(application.decidedAt
              ? [{ label: 'Fecha de decisión', value: formatInstant(application.decidedAt) }]
              : []),
            ...(application.decisionNote
              ? [
                  {
                    label: application.status === 'REJECTED' ? 'Motivo del rechazo' : 'Comentario',
                    value: application.decisionNote,
                    wide: true,
                  },
                ]
              : []),
          ]}
        />
        {inProcess && (
          <Stack direction="row" spacing={1.5}>
            <Button variant="contained" onClick={() => onDecide('approve')}>
              Aprobar
            </Button>
            <Button variant="outlined" color="error" onClick={() => onDecide('reject')}>
              Rechazar
            </Button>
          </Stack>
        )}
        {application.loanId && (
          <Button
            component={Link}
            to={`/prestamos/${application.loanId}`}
            variant="outlined"
            sx={{ alignSelf: 'flex-start' }}
          >
            Ver préstamo
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
