import Add from '@mui/icons-material/Add';
import Check from '@mui/icons-material/Check';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { queries } from '../api/queries';
import type { Applicant, Client, ClientInput } from '../api/types';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatDate } from '../shared/format';
import { DOCUMENT_LABEL } from '../shared/labels';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { color } from '../theme';
import { documentText, sameDocument } from './documentMatch';
import { DocumentWarning } from './DocumentWarning';

interface VerificationPanelProps {
  applicationId: number;
  applicant: Applicant;
  /** Cliente elegido en la búsqueda. Sin él se compara con el que tiene el mismo documento. */
  chosen: Client | null;
  onSearch: () => void;
  onLink: (client: Client) => void;
}

/** Compara lo declarado con el cliente sugerido por su documento o con el que se eligió al buscar. */
export function VerificationPanel({ applicationId, applicant, chosen, onSearch, onLink }: VerificationPanelProps) {
  const { matchingClientId } = applicant;
  const { data: matching, error, refetch } = useQuery({
    ...queries.client(matchingClientId ?? 0),
    enabled: matchingClientId !== undefined && !chosen,
  });
  const client = chosen ?? matching;
  const document = DOCUMENT_LABEL[applicant.documentType];

  if (!chosen && matchingClientId === undefined) {
    return (
      <Panel title="Verificar identidad">
        <Empty
          icon={PeopleOutlined}
          heading="h3"
          title={`Ningún cliente activo tiene este ${document === 'DPI' ? 'DPI' : 'pasaporte'}`}
          action={
            <>
              <Button variant="outlined" onClick={onSearch}>
                Buscar otro cliente
              </Button>
              <Button
                component={Link}
                to={`/solicitudes/${applicationId}/cliente`}
                variant="contained"
                startIcon={<Add />}
              >
                Registrar cliente
              </Button>
            </>
          }
        >
          Compruebe la identidad de la persona. Si es nueva, regístrela como cliente y después vincule la solicitud.
        </Empty>
      </Panel>
    );
  }
  if (!client) {
    return (
      <Panel title="Verificar identidad" padded={Boolean(error)}>
        {error ? (
          <LoadError error={error} onRetry={() => void refetch()} />
        ) : (
          <Loading label="Cargando cliente con el mismo documento" />
        )}
      </Panel>
    );
  }

  const rows = compare(applicant, client);
  const identical = rows.every(({ equal }) => equal);
  const matches = sameDocument(applicant, client);
  const same = `Un cliente activo tiene el mismo ${document === 'DPI' ? 'DPI' : 'pasaporte'}`;
  return (
    <Panel title="Verificar identidad">
      <Box sx={{ display: 'grid', gap: 1.5, px: { xs: 2, lg: 2.25 }, py: 1.75 }}>
        <DocumentWarning applicant={applicant} client={client} />
        {!matches ? (
          <div>
            Cliente elegido:{' '}
            <b>
              {client.firstName} {client.lastName}
            </b>
          </div>
        ) : identical ? (
          <div>
            <b>{same}:</b> {client.firstName} {client.lastName}, {document} {client.documentNumber}, nació el{' '}
            {formatDate(client.birthDate)}. Todos los datos coinciden.
          </div>
        ) : (
          <div>
            <b>{same}.</b> Es solo una sugerencia: compruebe la identidad de la persona antes de vincular.
          </div>
        )}
      </Box>
      {!identical && (
        <ResponsiveTable
          label="Comparación con el cliente registrado"
          columns={COLUMNS}
          rows={rows}
          rowKey={({ id }) => id}
          summary={(row) => <ComparisonSummary row={row} />}
        />
      )}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px 16px',
          px: { xs: 2, lg: 2.25 },
          py: 1.5,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {identical ? 'Falta este paso para poder aprobar.' : 'Los datos del cliente no cambian al vincular.'}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, '& > *': { flex: { xs: 1, md: 'none' } } }}>
          {!identical && <Button onClick={onSearch}>Buscar otro cliente</Button>}
          <Button variant="contained" onClick={() => onLink(client)}>
            Vincular a este cliente
          </Button>
        </Box>
      </Box>
    </Panel>
  );
}

interface Row {
  id: number;
  label: string;
  declared: string;
  registered: string;
  equal: boolean;
}

function compare(applicant: Applicant, client: Client): Row[] {
  const fields: [string, (data: ClientInput) => string][] = [
    ['Nombre', ({ firstName, lastName }) => `${firstName} ${lastName}`],
    ['Documento', documentText],
    ['Fecha de nacimiento', ({ birthDate }) => formatDate(birthDate)],
    ['Teléfono', ({ phone }) => phone],
    ['Correo electrónico', ({ email }) => email],
    ['Dirección', ({ address }) => address],
  ];
  return fields.map(([label, read], id) => {
    const declared = read(applicant);
    const registered = read(client);
    // Las mayúsculas no cuentan como diferencia, pero las tildes sí.
    return { id, label, declared, registered, equal: declared.toLowerCase() === registered.toLowerCase() };
  });
}

function Result({ equal }: { equal: boolean }) {
  const Icon = equal ? Check : WarningAmberOutlined;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        ...(!equal && { color: color.amber800, fontWeight: 600 }),
      }}
    >
      <Icon sx={{ fontSize: 16 }} />
      {equal ? 'Igual' : 'Distinto'}
    </Box>
  );
}

const wrap = (text: ReactNode) => <Box sx={{ overflowWrap: 'anywhere' }}>{text}</Box>;

const COLUMNS: Column<Row>[] = [
  { header: 'Dato', render: ({ label }) => label },
  { header: 'Declaró', render: ({ declared }) => wrap(declared) },
  { header: 'Cliente registrado', render: ({ registered }) => wrap(registered) },
  { header: 'Resultado', render: ({ equal }) => <Result equal={equal} /> },
];

function ComparisonSummary({ row }: { row: Row }) {
  const muted = { color: 'text.secondary' };
  return (
    <Box sx={{ overflowWrap: 'anywhere' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5 }}>
        <Box component="span" sx={muted}>
          {row.label}
        </Box>
        <Result equal={row.equal} />
      </Box>
      <div>{row.declared}</div>
      {!row.equal && (
        <div>
          <Box component="span" sx={muted}>
            Registrado:
          </Box>{' '}
          {row.registered}
        </div>
      )}
    </Box>
  );
}
