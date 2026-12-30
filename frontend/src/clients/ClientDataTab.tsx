import Box from '@mui/material/Box';
import { useOutletContext } from 'react-router';
import type { Client } from '../api/types';
import { ClientLoansPanel } from '../loans/ClientLoansPanel';
import { Facts } from '../shared/Facts';
import { formatDate } from '../shared/format';
import { DOCUMENT_LABEL } from '../shared/labels';
import { Panel } from '../shared/Panel';

/** Datos personales del cliente y resumen de sus préstamos. */
export function ClientDataTab() {
  const client = useOutletContext<Client>();
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 312px' },
        gap: 2.5,
        alignItems: 'start',
      }}
    >
      <Box sx={{ display: 'grid', gap: 2.5, minWidth: 0 }}>
        <Panel title="Identificación" padded>
          <Facts
            items={[
              { label: 'Nombre', value: client.firstName },
              { label: 'Apellido', value: client.lastName },
              { label: DOCUMENT_LABEL[client.documentType], value: client.documentNumber },
              { label: 'NIT', value: client.nit || 'No registrado' },
              { label: 'Fecha de nacimiento', value: formatDate(client.birthDate) },
            ]}
          />
        </Panel>
        <Panel title="Contacto" padded>
          <Facts
            items={[
              { label: 'Teléfono', value: client.phone },
              { label: 'Correo electrónico', value: client.email, wide: 'double' },
              { label: 'Dirección', value: client.address, wide: true },
            ]}
          />
        </Panel>
      </Box>
      <ClientLoansPanel clientId={client.id} />
    </Box>
  );
}
