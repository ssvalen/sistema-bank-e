import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useId, type ReactNode } from 'react';
import type { Product } from '../api/types';
import { AmountList } from '../shared/AmountList';
import { parseAmount } from '../shared/amount';
import { formatDate, formatMoney, formatMonths, formatRate } from '../shared/format';
import { DOCUMENT_LABEL } from '../shared/labels';
import type { PrivacyNotice } from './portalApi';
import { PortalHeading } from './PortalHeading';
import { PrivacyConsent } from './PrivacyConsent';
import { useRequest } from './request';
import { findProduct } from './requestForm';
import { SubmitProblem } from './SubmitProblem';

interface ReviewStepProps {
  products: Product[];
  notice: PrivacyNotice;
}

/** Paso 4: revisar, aceptar el aviso y enviar. Con un envío en duda solo permite repetirlo igual. */
export function ReviewStep({ products, notice }: ReviewStepProps) {
  const { form, advance, doubtful, sending, submit } = useRequest();
  const values = form.getValues();
  const product = findProduct(products, values.productId);
  const editable = !doubtful && !sending;
  const money = (text: string) => formatMoney(parseAmount(text) ?? 0);

  return (
    <>
      <PortalHeading title="Revise su solicitud">
        {doubtful ? 'Son los mismos datos que ya envió.' : 'Después de enviarla no podrá cambiarla.'}
      </PortalHeading>
      <Box
        component="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!sending) submit();
        }}
        sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3.5, maxWidth: 655 }}
      >
        <SubmitProblem />
        <ReviewSection title="El préstamo" change={editable && 'el préstamo'} onChange={() => advance(0)}>
          <AmountList
            items={[
              { label: 'Préstamo', value: product?.name ?? (doubtful ? 'El que eligió' : 'Sin elegir') },
              ...(product ? [{ label: 'Tasa anual', value: formatRate(product.annualRate) }] : []),
              { label: 'Monto', value: money(values.requestedAmount) },
              { label: 'Plazo', value: formatMonths(Number(values.requestedTerm)) },
              { label: 'Uso del dinero', value: values.purpose },
            ]}
          />
        </ReviewSection>
        <ReviewSection title="Sus datos" change={editable && 'sus datos'} onChange={() => advance(1)}>
          <AmountList
            items={[
              { label: 'Nombre', value: `${values.firstName} ${values.lastName}` },
              { label: DOCUMENT_LABEL[values.documentType], value: values.documentNumber },
              { label: 'Fecha de nacimiento', value: formatDate(values.birthDate) },
              { label: 'NIT', value: values.nit.trim() || 'No lo indicó' },
            ]}
          />
        </ReviewSection>
        <ReviewSection
          title="Contacto e ingresos"
          change={editable && 'contacto e ingresos'}
          onChange={() => advance(2)}
        >
          <AmountList
            items={[
              { label: 'Teléfono', value: values.phone },
              { label: 'Correo electrónico', value: values.email },
              { label: 'Dirección', value: values.address },
              { label: 'Ocupación', value: values.occupation },
              { label: 'Ingreso mensual', value: money(values.monthlyIncome) },
            ]}
          />
        </ReviewSection>
        {!doubtful && (
          <>
            <PrivacyConsent notice={notice} />
            <Typography>
              Al enviar verá un código de seguimiento. <b>Se muestra una sola vez</b>, así que tenga dónde guardarlo.
            </Typography>
          </>
        )}
        <Box sx={{ display: 'flex', gap: 1.5, '& > *': { flex: { xs: 1, sm: 'none' } } }}>
          {!doubtful && (
            <Button variant="outlined" disabled={sending} onClick={() => advance(2)}>
              Volver
            </Button>
          )}
          <Button type="submit" variant="contained" loading={sending} loadingPosition="start" startIcon={<span />}>
            {sending ? 'Enviando solicitud' : doubtful ? 'Enviar de nuevo' : 'Enviar solicitud'}
          </Button>
        </Box>
      </Box>
    </>
  );
}

interface ReviewSectionProps {
  title: string;
  /** Lo que se cambia, para el nombre accesible. Sin valor no se ofrece cambiarlo. */
  change: string | false;
  onChange: () => void;
  children: ReactNode;
}

function ReviewSection({ title, change, onChange, children }: ReviewSectionProps) {
  const id = useId();
  return (
    <Box component="section" aria-labelledby={id}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          minHeight: 36,
          borderBottom: '2px solid',
          borderColor: 'text.primary',
        }}
      >
        <Typography component="h2" variant="h2" id={id}>
          {title}
        </Typography>
        {change && (
          <Link component="button" type="button" aria-label={`Cambiar ${change}`} onClick={onChange} sx={{ py: 0.5 }}>
            Cambiar
          </Link>
        )}
      </Box>
      {children}
    </Box>
  );
}
