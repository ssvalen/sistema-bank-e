import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { Link } from 'react-router';
import type { TakeProblem } from './useTake';

interface TakeAlertProps {
  problem: TakeProblem | null;
  /** Ofrece abrir la solicitud cuando el aviso no está en su propia página. */
  withLink?: boolean;
}

/** Explica por qué no se pudo tomar una solicitud. */
export function TakeAlert({ problem, withLink = false }: TakeAlertProps) {
  if (!problem) return null;
  return (
    <Alert severity="warning">
      <AlertTitle>{problem.title}</AlertTitle>
      {problem.text}
      {withLink && problem.reviewId !== undefined && (
        <Box sx={{ mt: 1 }}>
          <Button component={Link} to={`/solicitudes/${problem.reviewId}`} variant="outlined" size="small">
            Revisar solicitud
          </Button>
        </Box>
      )}
    </Alert>
  );
}
