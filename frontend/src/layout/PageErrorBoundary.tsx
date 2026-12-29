import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Button from '@mui/material/Button';
import { useRouteError } from 'react-router';
import { PageLoadError } from './lazyPage';

/** Mantiene el resto de la aplicación en pantalla cuando una página no se puede mostrar. */
export function PageErrorBoundary() {
  const notDownloaded = useRouteError() instanceof PageLoadError;
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" onClick={() => window.location.reload()}>
          Recargar página
        </Button>
      }
    >
      <AlertTitle>{notDownloaded ? 'No se pudo descargar esta página' : 'Ocurrió un error inesperado'}</AlertTitle>
      {notDownloaded
        ? 'Revise la conexión y recargue la página. También puede ocurrir si el sistema se actualizó.'
        : 'La pantalla no pudo mostrarse. Recargue la página e intente de nuevo.'}
    </Alert>
  );
}
