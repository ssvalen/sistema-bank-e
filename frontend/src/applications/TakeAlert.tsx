import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { Link } from 'react-router';
import { useCurrentUser } from '../auth/user';
import type { TakeProblem } from './useTake';

interface TakeAlertProps {
  problem: TakeProblem | null;
  /** El aviso está en el buzón y no en la propia solicitud. */
  inInbox?: boolean;
}

/** Explica por qué no se pudo tomar una solicitud. */
export function TakeAlert({ problem, inInbox = false }: TakeAlertProps) {
  const { canSupervise } = useCurrentUser();
  if (!problem) return null;
  const { title, text, taken } = problem;
  // El buzón del oficial no incluye las solicitudes de otras personas.
  const removed = inInbox && !canSupervise;
  return (
    <Alert severity="warning">
      <AlertTitle>{title}</AlertTitle>
      {text}
      {taken &&
        (removed
          ? `Ya no aparece en su listado, porque la decisión le corresponde a ${taken.by}.`
          : `Puede revisarla, pero la decisión le corresponde a ${taken.by}.`)}
      {inInbox && taken && (
        <Box sx={{ mt: 1 }}>
          <Button component={Link} to={`/solicitudes/${taken.id}`} variant="outlined" size="small">
            Revisar solicitud
          </Button>
        </Box>
      )}
    </Alert>
  );
}
