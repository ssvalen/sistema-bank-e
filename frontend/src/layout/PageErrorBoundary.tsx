import ErrorOutlined from '@mui/icons-material/ErrorOutlined';
import Button from '@mui/material/Button';
import { useRouteError } from 'react-router';
import { Empty } from '../shared/Feedback';
import { Panel } from '../shared/Panel';
import { PageLoadError } from './lazyPage';

/** Mantiene el resto de la aplicación en pantalla cuando una página no se puede mostrar. */
export function PageErrorBoundary() {
  const notDownloaded = useRouteError() instanceof PageLoadError;
  return (
    <Panel>
      <div role="alert">
        <Empty
          icon={ErrorOutlined}
          title={notDownloaded ? 'No se pudo descargar esta página' : 'Ocurrió un error inesperado'}
          action={
            <Button variant="contained" onClick={() => window.location.reload()}>
              Recargar página
            </Button>
          }
        >
          {notDownloaded
            ? 'Revise la conexión y recargue la página. También puede ocurrir si el sistema se actualizó.'
            : 'La pantalla no pudo mostrarse. Recargue la página e intente de nuevo.'}
        </Empty>
      </div>
    </Panel>
  );
}
