import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import type { Applicant, Client } from '../api/types';
import { documentText, sameDocument } from './documentMatch';

/** Advierte que el cliente elegido tiene otro documento. No impide vincular. */
export function DocumentWarning({ applicant, client }: { applicant: Applicant; client: Client }) {
  if (sameDocument(applicant, client)) return null;
  return (
    <Alert severity="warning">
      <AlertTitle>El cliente está registrado con otro documento</AlertTitle>
      La persona declaró {documentText(applicant)} y el cliente tiene {documentText(client)}. Compruebe que sea la misma
      persona antes de vincular, porque no se puede deshacer.
    </Alert>
  );
}
