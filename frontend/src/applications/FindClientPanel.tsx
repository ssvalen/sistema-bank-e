import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { queries } from '../api/queries';
import type { Client } from '../api/types';
import { LoadError, Loading } from '../shared/Feedback';
import { formatDate } from '../shared/format';
import { DOCUMENT_LABEL } from '../shared/labels';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { useDelayed } from '../shared/useDelayed';
import { color } from '../theme';

const RESULTS = 10;
const MIN_LENGTH = 2;

interface FindClientPanelProps {
  applicationId: number;
  onChoose: (client: Client) => void;
  onClose: () => void;
}

/** Busca al cliente al que se vinculará una solicitud del portal. */
export function FindClientPanel({ applicationId, onChoose, onClose }: FindClientPanelProps) {
  const titleId = useId();
  const resultsId = useId();
  const [text, setText] = useState('');
  const [chosenId, setChosenId] = useState<number | null>(null);
  const search = useDelayed(text.trim());
  const ready = search.length >= MIN_LENGTH;
  const { data, error, isPlaceholderData, refetch } = useQuery({
    ...queries.clients({ search, page: 0, size: RESULTS }),
    enabled: ready,
  });
  const current = ready && search === text.trim() && !isPlaceholderData ? data : undefined;
  const chosen = current?.items.find(({ id }) => id === chosenId);

  return (
    <SidePanel titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && onClose()}>
      <SidePanelHeader id={titleId} title="Buscar cliente para vincular" subtitle={`Solicitud ${applicationId}`} />
      <SidePanelBody>
        <TextField
          autoFocus
          fullWidth
          type="search"
          label="Nombre o identificación"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setChosenId(null);
          }}
          slotProps={{ htmlInput: { maxLength: 100, autoComplete: 'off' } }}
        />
        {error && ready ? (
          <LoadError error={error} onRetry={() => void refetch()} />
        ) : text.trim().length >= MIN_LENGTH && !current ? (
          <Loading label="Buscando clientes" rows={3} />
        ) : null}
        <div>
          <Typography id={resultsId} role="status" component="p" sx={{ fontWeight: 600 }}>
            {current && describe(current.total)}
          </Typography>
          {current && current.items.length > 0 && (
            <RadioGroup
              aria-labelledby={resultsId}
              value={chosenId ?? ''}
              onChange={(event) => setChosenId(Number(event.target.value))}
              sx={{ gap: 1, mt: 1 }}
            >
              {current.items.map((client) => (
                <ClientOption key={client.id} client={client} />
              ))}
            </RadioGroup>
          )}
        </div>
        <Typography sx={{ color: 'text.secondary' }}>
          Si la persona no está registrada,{' '}
          <Link
            component={RouterLink}
            to={`/solicitudes/${applicationId}/cliente`}
            sx={{ display: 'inline-block', py: '3px' }}
          >
            regístrela como cliente
          </Link>
          .
        </Typography>
      </SidePanelBody>
      <SidePanelActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button variant="contained" disabled={!chosen} onClick={() => chosen && onChoose(chosen)}>
          Continuar
        </Button>
      </SidePanelActions>
    </SidePanel>
  );
}

function describe(total: number): string {
  if (total === 0) return 'Ningún cliente coincide. Revise el nombre o el número.';
  if (total > RESULTS) return `${total} clientes encontrados. Se muestran ${RESULTS}. Escriba más para reducir la lista.`;
  return total === 1 ? '1 cliente encontrado' : `${total} clientes encontrados`;
}

function ClientOption({ client }: { client: Client }) {
  return (
    <Box
      component="label"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        alignItems: 'center',
        columnGap: 1,
        p: 1,
        border: `1px solid ${color.gray400}`,
        borderRadius: '6px',
        overflowWrap: 'anywhere',
        cursor: 'pointer',
        '&:hover': { bgcolor: color.indigo50 },
        '&:has(:checked)': { borderColor: color.indigo600, bgcolor: color.indigo50 },
      }}
    >
      <Radio size="small" value={client.id} />
      <Box
        component="span"
        sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 2, pr: 1 }}
      >
        <b>
          {client.lastName}, {client.firstName}
        </b>
        <span>
          {DOCUMENT_LABEL[client.documentType]} {client.documentNumber}
        </span>
        <Box component="span" sx={{ width: '100%', color: 'text.secondary', fontSize: '0.8125rem' }}>
          Nació el {formatDate(client.birthDate)}
        </Box>
      </Box>
    </Box>
  );
}
