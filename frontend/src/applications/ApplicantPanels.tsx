import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { Link as RouterLink } from 'react-router';
import type { Applicant } from '../api/types';
import { Facts } from '../shared/Facts';
import { formatDate, formatInstant } from '../shared/format';
import { DOCUMENT_LABEL } from '../shared/labels';
import { Panel } from '../shared/Panel';

/** Lo que la persona escribió en el portal. Se conserva aunque el cliente vinculado tenga otros datos. */
export function DeclaredData({ applicant }: { applicant: Applicant }) {
  return (
    <Panel
      title="Datos declarados"
      padded
      action={
        <Box component="span" sx={{ color: 'text.secondary' }}>
          Tal como los escribió en el portal. No se corrigen
        </Box>
      }
    >
      <Facts
        items={[
          { label: 'Nombre', value: `${applicant.firstName} ${applicant.lastName}` },
          { label: DOCUMENT_LABEL[applicant.documentType], value: applicant.documentNumber },
          { label: 'Fecha de nacimiento', value: formatDate(applicant.birthDate) },
          { label: 'NIT', value: applicant.nit || 'No declarado' },
          { label: 'Teléfono', value: applicant.phone },
          { label: 'Correo electrónico', value: applicant.email, wide: 'double' },
          { label: 'Dirección', value: applicant.address, wide: true },
        ]}
      />
    </Panel>
  );
}

interface VerifiedIdentityProps {
  applicant: Applicant;
  clientId: number;
  clientName?: string;
}

/** Quién comprobó la identidad y a qué cliente quedó vinculada la solicitud. */
export function VerifiedIdentity({ applicant, clientId, clientName }: VerifiedIdentityProps) {
  return (
    <Panel title="Identidad verificada" padded>
      <Facts
        items={[
          {
            label: 'Cliente vinculado',
            value: (
              <Link component={RouterLink} to={`/clientes/${clientId}`} sx={{ display: 'inline-block', py: '2px' }}>
                {clientName ?? 'Ver cliente'}
              </Link>
            ),
          },
          ...(applicant.verifiedBy ? [{ label: 'Verificó', value: applicant.verifiedBy }] : []),
          ...(applicant.verifiedAt ? [{ label: 'Fecha', value: formatInstant(applicant.verifiedAt) }] : []),
        ]}
      />
    </Panel>
  );
}
