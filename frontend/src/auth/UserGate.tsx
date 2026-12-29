import Button from '@mui/material/Button';
import { useQuery } from '@tanstack/react-query';
import { useMemo, type ReactNode } from 'react';
import { errorMessage } from '../api/errors';
import { queries } from '../api/queries';
import { FullPageLoading, FullPageMessage } from '../shared/FullPage';
import { session } from './session';
import { toCurrentUser, UserContext } from './user';

export function UserGate({ children }: { children: ReactNode }) {
  const { data, error, refetch, isFetching } = useQuery(queries.me());
  const user = useMemo(() => data && toCurrentUser(data), [data]);

  const logout = (
    <Button variant="outlined" onClick={() => void session.logout()}>
      Cerrar sesión
    </Button>
  );

  if (user && user.roles.length > 0) return <UserContext value={user}>{children}</UserContext>;
  if (user) {
    return (
      <FullPageMessage severity="warning" title="Su usuario no tiene un rol asignado" action={logout}>
        Ingresó como {user.displayName}, pero todavía no tiene permisos para usar el sistema. Solicite a la
        persona administradora que le asigne un rol y vuelva a ingresar.
      </FullPageMessage>
    );
  }
  if (error) {
    return (
      <FullPageMessage
        severity="error"
        title="No se pudieron cargar sus datos de usuario"
        action={
          <>
            <Button variant="contained" loading={isFetching} onClick={() => void refetch()}>
              Reintentar
            </Button>
            {logout}
          </>
        }
      >
        {errorMessage(error)}
      </FullPageMessage>
    );
  }
  return <FullPageLoading label="Cargando sus datos" />;
}
