import { useState } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './AppProviders';
import { SessionGate } from './auth/SessionGate';
import { UserGate } from './auth/UserGate';
import { routes } from './routes';

// El enrutador lee la dirección al crearse, por eso se crea después de recuperar la ruta solicitada.
function AppRouter() {
  const [router] = useState(() => createBrowserRouter(routes));
  return <RouterProvider router={router} />;
}

export function App() {
  return (
    <AppProviders>
      <SessionGate>
        <UserGate>
          <AppRouter />
        </UserGate>
      </SessionGate>
    </AppProviders>
  );
}
