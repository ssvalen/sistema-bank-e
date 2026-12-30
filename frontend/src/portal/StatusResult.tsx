import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { ContactOptions } from './Contact';
import type { PortalInfo, PublicStatus } from './portalApi';
import { PortalHeading } from './PortalHeading';
import { StepBar } from './StepBar';

const RESULT: Record<PublicStatus, { title: string; text: string; step: number; last: string }> = {
  RECEIVED: {
    title: 'Su solicitud fue recibida',
    text: 'Todavía no ha comenzado la revisión.',
    step: 0,
    last: 'Decisión',
  },
  IN_REVIEW: {
    title: 'Su solicitud está en revisión',
    text: 'Todavía no hay una decisión.',
    step: 1,
    last: 'Decisión',
  },
  APPROVED: { title: 'Su solicitud fue aprobada', text: 'La revisión terminó.', step: 2, last: 'Aprobada' },
  REJECTED: {
    title: 'Su solicitud no fue aprobada',
    text: 'La revisión terminó. Por este medio no se muestran los motivos.',
    step: 2,
    last: 'No aprobada',
  },
};

interface StatusResultProps {
  status: PublicStatus;
  info?: PortalInfo;
  onAnother: () => void;
}

/** Estado general de una solicitud, sin datos personales. */
export function StatusResult({ status, info, onAnother }: StatusResultProps) {
  const { title, text, step, last } = RESULT[status];
  const contact = info && (info.contactPhone || info.contactEmail);
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3, maxWidth: 600, mx: 'auto' }}>
      <PortalHeading title={title}>{text}</PortalHeading>
      {status === 'APPROVED' && contact && (
        <section>
          <Typography component="h2" variant="h2" sx={{ mb: 0.5 }}>
            Qué sigue
          </Typography>
          <Typography>
            Para conocer los siguientes pasos, comuníquese con nosotros por medio de <ContactOptions {...info} />.
          </Typography>
        </section>
      )}
      <StepBar label="Avance" steps={['Recibida', 'En revisión', last]} current={step} finished={step === 2} />
      <div>
        <Button variant="outlined" onClick={onAnother}>
          Consultar otro código
        </Button>
      </div>
    </Box>
  );
}
