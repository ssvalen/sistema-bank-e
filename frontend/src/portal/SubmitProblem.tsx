import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useEffect, useRef } from 'react';
import { useRequest, type Problem } from './request';

const TEXT: Record<Exclude<Problem, 'unknown'>, string> = {
  rate: 'Hay demasiados intentos desde su conexión. Espere un momento e intente de nuevo. No cierre ni recargue esta página para no perder sus datos.',
  full: 'Por ahora no recibimos más solicitudes en línea. Sus datos siguen aquí y puede intentar más tarde si no cierra ni recarga esta página.',
  product: 'El préstamo que eligió ya no está disponible. Elija otro. Conservamos en pantalla los demás datos.',
  data: 'Hay datos que no se aceptaron. Revíselos y envíela de nuevo. Los demás datos siguen aquí.',
  size: 'La información es demasiado grande. Acorte los textos e intente de nuevo. Sus datos siguen aquí.',
  other: 'No se pudo completar el envío. Intente de nuevo en un momento. Sus datos siguen aquí.',
};

/** Explica por qué no se envió la solicitud o que no se sabe si llegó. Recibe el foco en cada intento fallido. */
export function SubmitProblem() {
  const { problem, doubtful, sending, advance } = useRequest();
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problem) alert.current?.focus();
  }, [problem]);

  if (!problem || sending) return null;
  const { kind } = problem;

  if (doubtful) {
    return (
      <Alert ref={alert} tabIndex={-1} severity="warning">
        <AlertTitle>No sabemos si su solicitud llegó</AlertTitle>
        <p style={{ margin: 0 }}>
          {kind === 'rate'
            ? 'Hay demasiados intentos desde su conexión. Espere un momento y envíela de nuevo sin riesgo, porque '
            : 'Se perdió la conexión antes de recibir la respuesta. Puede enviarla de nuevo sin riesgo, porque '}
          no se creará otra solicitud. Al terminar verá su código. Solo sirve el último que reciba.
        </p>
        <p style={{ margin: '8px 0 0' }}>
          <b>No cierre ni recargue esta página.</b> Si lo hace, no podremos reconocer que es el mismo envío.
        </p>
      </Alert>
    );
  }
  if (kind === 'unknown') return null;
  return (
    <Alert ref={alert} tabIndex={-1} severity={kind === 'data' || kind === 'size' ? 'error' : 'warning'}>
      <AlertTitle>No se envió su solicitud</AlertTitle>
      {TEXT[kind]}
      {kind === 'product' && (
        <Box sx={{ mt: 1.5 }}>
          <Button variant="outlined" onClick={() => advance(0)}>
            Elegir otro préstamo
          </Button>
        </Box>
      )}
    </Alert>
  );
}
