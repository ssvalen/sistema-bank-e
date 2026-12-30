import Block from '@mui/icons-material/Block';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import Button from '@mui/material/Button';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { Empty } from '../shared/Feedback';
import { FullPageMessage } from '../shared/FullPage';
import { Panel } from '../shared/Panel';
import { Trail } from '../shared/Trail';

const toClients = (
  <Button component={Link} to="/clientes" variant="contained">
    Ir a clientes
  </Button>
);

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Página no encontrada - Gestión de préstamos';
  }, []);
  return (
    <Panel>
      <Trail current="Página no encontrada" />
      <Empty heading="h1" icon={SearchOutlined} title="Página no encontrada" action={toClients}>
        La dirección no existe o el registro ya no está disponible.
      </Empty>
    </Panel>
  );
}

/** Aviso de rol sin permiso. `page` indica que ocupa toda la página y no una pestaña. */
export function NoPermission({ page = false }: { page?: boolean }) {
  return (
    <Panel>
      {page && <Trail current="Sin permiso" />}
      <div role="alert">
        <Empty heading={page ? 'h1' : 'h2'} icon={Block} title="Su rol no permite usar esta sección" action={toClients}>
          Si la necesita para su trabajo, pida el acceso a la persona administradora.
        </Empty>
      </div>
    </Panel>
  );
}

/** Error que impide mostrar incluso el marco de la aplicación. */
export function RouteErrorPage() {
  return (
    <FullPageMessage
      kind="error"
      title="Ocurrió un error inesperado"
      action={
        <Button variant="contained" onClick={() => window.location.assign('/clientes')}>
          Volver a clientes
        </Button>
      }
    >
      La pantalla no pudo mostrarse. Vuelva a clientes e intente de nuevo.
    </FullPageMessage>
  );
}
