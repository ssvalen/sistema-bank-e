import ErrorOutlined from '@mui/icons-material/ErrorOutlined';
import InboxOutlined from '@mui/icons-material/InboxOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useFormState } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { Loading } from '../shared/Feedback';
import { ContactStep } from './ContactStep';
import { LoanStep } from './LoanStep';
import { PersonStep } from './PersonStep';
import { portalQueries } from './portalApi';
import { PortalMessage } from './PortalMessage';
import { ReviewStep } from './ReviewStep';
import { useRequest } from './request';
import { REVIEW_STEP, STEPS } from './requestForm';
import { StepBar } from './StepBar';
import { TrackingCodePage } from './TrackingCodePage';

const track = (
  <Button component={Link} to="/seguimiento" variant="contained">
    Consultar mi solicitud
  </Button>
);

/** Solicitud en cuatro pasos. El paso está en el historial para que el botón Atrás no saque del formulario. */
export function RequestPage() {
  const { form, reached, doubtful, sending, trackingCode } = useRequest();
  const { isDirty } = useFormState({ control: form.control });
  const { state } = useLocation();
  const info = useQuery(portalQueries.info);
  const products = useQuery(portalQueries.products);

  if (trackingCode) return <TrackingCodePage code={trackingCode} />;

  const asked = Number((state as { step?: unknown } | null)?.step) || 0;
  // Con un envío en curso o en duda solo se ve la revisión, porque los datos no deben cambiar.
  const locked = doubtful !== null || sending;
  const step = locked ? REVIEW_STEP : Math.max(0, Math.min(asked, reached));
  const started = isDirty || reached > 0 || locked;

  if (!info.data || !products.data) {
    if (!info.isError && !products.isError) return <Loading label="Cargando préstamos disponibles" rows={5} />;
    return (
      <PortalMessage
        icon={ErrorOutlined}
        title="El servicio no está disponible"
        action={
          <Button
            variant="contained"
            loading={info.isFetching || products.isFetching}
            onClick={() => {
              if (!info.data) void info.refetch();
              if (!products.data) void products.refetch();
            }}
          >
            Intentar de nuevo
          </Button>
        }
      >
        No pudimos cargar el formulario. Revise su conexión o intente más tarde. No se envió ningún dato.
      </PortalMessage>
    );
  }
  // Lo escrito se conserva aunque el portal deje de recibir solicitudes. Al enviar se explica el motivo.
  if (!started && !info.data.acceptingApplications) {
    return (
      <PortalMessage icon={InboxOutlined} title="Por ahora no recibimos solicitudes nuevas" action={track}>
        Intente más tarde. Si ya envió una solicitud, puede consultar su estado.
      </PortalMessage>
    );
  }
  if (!started && products.data.length === 0) {
    return (
      <PortalMessage icon={InboxOutlined} title="No hay préstamos disponibles" action={track}>
        Por ahora no se reciben solicitudes en línea. Si ya envió una, puede consultar su estado.
      </PortalMessage>
    );
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: { xs: 3, md: 4 } }}>
      <StepBar
        label={`Paso ${step + 1} de ${STEPS.length}`}
        steps={STEPS.map(({ name }) => name)}
        current={step}
        numbered
      />
      {step === 0 && <LoanStep products={products.data} />}
      {step === 1 && <PersonStep products={products.data} />}
      {step === 2 && <ContactStep products={products.data} />}
      {step === REVIEW_STEP && <ReviewStep products={products.data} notice={info.data.privacyNotice} />}
    </Box>
  );
}
