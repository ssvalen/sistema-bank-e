import LockOutlined from '@mui/icons-material/LockOutlined';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Application, Client } from '../api/types';
import { useCurrentUser } from '../auth/user';
import { NoPermission, NotFoundPage } from '../layout/MessagePages';
import { ClientLoansPanel } from '../loans/ClientLoansPanel';
import { AmountList } from '../shared/AmountList';
import { Facts } from '../shared/Facts';
import { LoadError, Loading } from '../shared/Feedback';
import { formatInstant, formatMoney, formatMonths, formatRate } from '../shared/format';
import { PageHeader } from '../shared/PageHeader';
import { recoverFocus, useFocusRecovery } from '../shared/pageTitle';
import { Panel } from '../shared/Panel';
import { useRouteId } from '../shared/routeId';
import { ApplicationStatusChip, VerificationChip } from '../shared/StatusChip';
import { DeclaredData, VerifiedIdentity } from './ApplicantPanels';
import { AssignmentHistory } from './AssignmentHistory';
import { AssignPanel } from './AssignPanel';
import { DecisionPanel, type Decision } from './DecisionPanel';
import { FindClientPanel } from './FindClientPanel';
import { LinkClientDialog } from './LinkClientDialog';
import { TakeAlert } from './TakeAlert';
import { useTake } from './useTake';
import { VerificationPanel } from './VerificationPanel';

const PARENTS = [{ label: 'Solicitudes', to: '/solicitudes' }];
const LOCKED_ID = 'motivo-sin-aprobar';
const STACK = { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: { xs: 2, md: 2.5 } };

export function ApplicationPage() {
  const { canManage } = useCurrentUser();
  const id = useRouteId();
  if (!canManage) return <NoPermission page />;
  return id === null ? <NotFoundPage /> : <ApplicationLoader key={id} id={id} />;
}

function ApplicationLoader({ id }: { id: number }) {
  const { data, error, refetch } = useQuery(queries.application(id));

  if (hasCode(error, 'NOT_FOUND')) return <NotFoundPage />;
  if (data) return <ApplicationContent application={data} />;
  return (
    <>
      <PageHeader title={`Solicitud ${id}`} parents={PARENTS} />
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Panel>
          <Loading label="Cargando solicitud" rows={8} />
        </Panel>
      )}
    </>
  );
}

/** Panel abierto, con la solicitud tal como se veía al abrirlo. */
type OpenPanel = { action: Decision | 'assign'; application: Application };

/** Datos, condiciones e historial de una solicitud, y lo que se puede hacer con ella. */
function ApplicationContent({ application }: { application: Application }) {
  const { canSupervise } = useCurrentUser();
  const { clientId } = application;
  const { data: client } = useQuery({ ...queries.client(clientId ?? 0), enabled: clientId !== undefined });
  const { data: loans } = useQuery({ ...queries.clientLoans(clientId ?? 0), enabled: clientId !== undefined });
  const { data: applicant, error: applicantError, refetch: reloadApplicant } = useQuery(queries.applicant(application.id));
  const { verified } = application;
  const person = verified ? client : applicant;
  const clientName = person ? `${person.firstName} ${person.lastName}` : undefined;
  const { take, takingId, problem } = useTake();
  const [panel, setPanel] = useState<OpenPanel | null>(null);
  const [searching, setSearching] = useState(false);
  const [chosen, setChosen] = useState<Client | null>(null);
  const [linking, setLinking] = useState<Client | null>(null);
  const [alreadyLinked, setAlreadyLinked] = useState(false);
  const inProcess = application.status === 'IN_PROCESS';
  const free = !application.assignedTo;
  // Los botones cambian con la persona responsable.
  useFocusRecovery(application.assignedTo);
  // Al tomarla en el buzón, el botón que tenía el foco quedó en la otra página.
  const { state } = useLocation();
  const taken = Boolean((state as { taken?: boolean } | null)?.taken);
  useEffect(() => {
    if (taken) recoverFocus();
  }, [taken]);
  const open = (action: OpenPanel['action']) => setPanel({ action, application });

  return (
    <Box sx={STACK}>
      <PageHeader
        title={`Solicitud ${application.id}`}
        parents={PARENTS}
        actions={
          inProcess &&
          (canSupervise || free || application.assignedToMe) && (
            <>
              {canSupervise && (
                <Button variant="outlined" disabled={takingId !== undefined} onClick={() => open('assign')}>
                  {free ? 'Asignar' : 'Reasignar'}
                </Button>
              )}
              {free && (
                <Button variant="contained" loading={takingId !== undefined} onClick={() => take(application)}>
                  Tomar solicitud
                </Button>
              )}
              {application.assignedToMe && (
                <>
                  <Button variant="outlined" color="error" onClick={() => open('reject')}>
                    Rechazar
                  </Button>
                  <Button
                    variant="contained"
                    disabled={!verified}
                    aria-describedby={verified ? undefined : LOCKED_ID}
                    onClick={() => open('approve')}
                  >
                    Aprobar
                  </Button>
                </>
              )}
            </>
          )
        }
      >
        <ApplicationStatusChip status={application.status} />
        {(applicant || !verified) && <VerificationChip verified={verified} />}
        {!verified && clientName && (
          <span>
            Solicitante: <b>{clientName}</b>
          </span>
        )}
        {clientId !== undefined && (
          <span>
            Cliente:{' '}
            <Link component={RouterLink} to={`/clientes/${clientId}`} sx={{ display: 'inline-block', py: '2px' }}>
              {clientName ?? 'Ver cliente'}
            </Link>
          </span>
        )}
        <span>
          {applicant || !verified ? 'Portal,' : 'Registrada el'} {formatInstant(application.createdAt)}
        </span>
        <span>Responsable: {application.assignedTo ?? 'Sin asignar'}</span>
      </PageHeader>

      <TakeAlert problem={problem} />
      {alreadyLinked && (
        <Alert severity="warning">
          <AlertTitle>Esta solicitud ya tenía un cliente vinculado</AlertTitle>
          Se vinculó mientras usted la revisaba. No se hizo ningún cambio y los datos ya están actualizados.
        </Alert>
      )}
      {inProcess && application.assignedToMe && !verified && (
        <Alert severity="warning" id={LOCKED_ID} role="note" icon={<LockOutlined fontSize="inherit" />}>
          <b>Todavía no se puede aprobar.</b> Primero verifique la identidad y vincule la solicitud a un cliente. Sí se
          puede rechazar.
        </Alert>
      )}
      {inProcess && !application.assignedToMe && (
        <Alert severity="info">
          {free
            ? verified
              ? 'Tome la solicitud para poder aprobarla o rechazarla.'
              : 'Llegó por el portal y todavía no tiene un cliente vinculado. Tómela para verificar la identidad de la persona.'
            : `La tiene ${application.assignedTo}. Solo quien la tiene asignada puede aprobarla o rechazarla.`}
        </Alert>
      )}

      <Box
        sx={{
          ...STACK,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 312px' },
          alignItems: 'start',
        }}
      >
        <Box sx={STACK}>
          {!inProcess && <DecisionSummary application={application} />}
          {inProcess && application.assignedToMe && !verified && applicant && (
            <VerificationPanel
              applicationId={application.id}
              applicant={applicant}
              chosen={chosen}
              onSearch={() => setSearching(true)}
              onLink={setLinking}
            />
          )}
          {verified && applicant && clientId !== undefined && (
            <VerifiedIdentity applicant={applicant} clientId={clientId} clientName={clientName} />
          )}
          <Request application={application} />
          {applicant ? (
            <DeclaredData applicant={applicant} />
          ) : (
            applicantError && <LoadError error={applicantError} onRetry={() => void reloadApplicant()} />
          )}
          <AssignmentHistory application={application} fromPortal={Boolean(applicant) || !verified} />
        </Box>
        <Box
          sx={{
            ...STACK,
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: clientId === undefined ? 'minmax(0, 1fr)' : 'repeat(2, minmax(0, 1fr))',
              lg: 'minmax(0, 1fr)',
            },
            alignItems: 'start',
          }}
        >
          <Conditions application={application} />
          {clientId !== undefined && <ClientLoansPanel clientId={clientId} />}
        </Box>
      </Box>

      {searching && (
        <FindClientPanel
          applicationId={application.id}
          onClose={() => setSearching(false)}
          onChoose={(client) => {
            setSearching(false);
            setChosen(client);
          }}
        />
      )}
      {linking && applicant && (
        <LinkClientDialog
          application={application}
          applicant={applicant}
          client={linking}
          onClose={() => setLinking(null)}
          onAlreadyLinked={() => setAlreadyLinked(true)}
        />
      )}
      {panel?.action === 'assign' && (
        <AssignPanel application={panel.application} clientName={clientName} onClose={() => setPanel(null)} />
      )}
      {panel && panel.action !== 'assign' && (
        <DecisionPanel
          application={panel.application}
          decision={panel.action}
          clientName={clientName}
          loans={loans}
          onClose={() => setPanel(null)}
        />
      )}
    </Box>
  );
}

function DecisionSummary({ application }: { application: Application }) {
  const { status, decidedBy, decidedAt, approvedAmount, approvedTerm, decisionNote, loanId } = application;
  return (
    <Panel
      title="Decisión"
      padded
      action={
        loanId && (
          <Button component={RouterLink} to={`/prestamos/${loanId}`} size="small">
            Ver préstamo
          </Button>
        )
      }
    >
      <Facts
        items={[
          ...(decidedBy ? [{ label: 'Decidió', value: decidedBy }] : []),
          ...(decidedAt ? [{ label: 'Fecha de decisión', value: formatInstant(decidedAt) }] : []),
          ...(approvedAmount != null ? [{ label: 'Monto aprobado', value: formatMoney(approvedAmount) }] : []),
          ...(approvedTerm != null ? [{ label: 'Plazo aprobado', value: formatMonths(approvedTerm) }] : []),
          ...(decisionNote
            ? [
                {
                  label: status === 'REJECTED' ? 'Motivo del rechazo' : 'Comentario',
                  value: decisionNote,
                  wide: true,
                },
              ]
            : []),
        ]}
      />
    </Panel>
  );
}

function Request({ application }: { application: Application }) {
  return (
    <Panel title="Lo que solicita" padded>
      <Facts
        items={[
          { label: 'Monto solicitado', value: formatMoney(application.requestedAmount) },
          { label: 'Plazo solicitado', value: formatMonths(application.requestedTerm) },
          { label: 'Ingreso mensual', value: formatMoney(application.monthlyIncome) },
          { label: 'Ocupación', value: application.occupation },
          { label: 'Destino del crédito', value: application.purpose, wide: 'double' },
          ...(application.notes ? [{ label: 'Observaciones', value: application.notes, wide: true }] : []),
        ]}
      />
    </Panel>
  );
}

function Conditions({ application }: { application: Application }) {
  const { status, productId, productName, annualRate, minAmount, minTerm, maxTerm } = application;
  const inProcess = status === 'IN_PROCESS';
  const { data: products } = useQuery({ ...queries.products(), enabled: inProcess });
  // El servidor solo devuelve aquí los modelos activos.
  const inactive = inProcess && products !== undefined && !products.some(({ id }) => id === productId);

  return (
    <Panel title="Condiciones fijadas al registrar" padded>
      <AmountList
        items={[
          { label: 'Modelo', value: productName },
          { label: 'Tasa anual', value: formatRate(annualRate) },
          { label: 'Monto mínimo', value: formatMoney(minAmount) },
          { label: 'Límites de plazo', value: `${minTerm} a ${maxTerm} meses` },
        ]}
      />
      {inactive && (
        <Alert severity="warning" sx={{ mt: 1.5 }}>
          El modelo está desactivado y no admite solicitudes nuevas. Esta conserva sus condiciones y se puede decidir.
        </Alert>
      )}
    </Panel>
  );
}
