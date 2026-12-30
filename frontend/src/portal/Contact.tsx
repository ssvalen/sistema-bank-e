import Link from '@mui/material/Link';
import type { PortalInfo } from './portalApi';

const TARGET = { display: 'inline-block', py: '3px' };

export function PhoneLink({ phone }: { phone: string }) {
  return <Link sx={TARGET} href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</Link>;
}

export function EmailLink({ email }: { email: string }) {
  return <Link sx={TARGET} href={`mailto:${email}`}>{email}</Link>;
}

/** Medios de contacto de la entidad. Muestra solo los que existan. */
export function ContactOptions({ contactPhone, contactEmail }: Pick<PortalInfo, 'contactPhone' | 'contactEmail'>) {
  return (
    <>
      {contactPhone && <PhoneLink phone={contactPhone} />}
      {contactPhone && contactEmail && ' o '}
      {contactEmail && <EmailLink email={contactEmail} />}
    </>
  );
}
