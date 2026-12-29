import Paper from '@mui/material/Paper';
import { useOutletContext } from 'react-router';
import type { Client } from '../api/types';
import { Facts } from '../shared/Facts';
import { formatDate } from '../shared/format';
import { DOCUMENT_LABEL } from '../shared/labels';

export function ClientDataTab() {
  const client = useOutletContext<Client>();
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Facts
        items={[
          { label: 'Nombre', value: client.firstName },
          { label: 'Apellido', value: client.lastName },
          { label: DOCUMENT_LABEL[client.documentType], value: client.documentNumber },
          { label: 'NIT', value: client.nit || 'No registrado' },
          { label: 'Fecha de nacimiento', value: formatDate(client.birthDate) },
          { label: 'Teléfono', value: client.phone },
          { label: 'Correo electrónico', value: client.email, wide: true },
          { label: 'Dirección', value: client.address, wide: true },
        ]}
      />
    </Paper>
  );
}
