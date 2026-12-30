import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createQueryClient } from '../api/queryClient';
import { portalRoutes } from './portalRoutes';
import { portalTheme } from './portalTheme';

/** Portal público. No comparte sesión, datos ni enrutador con la aplicación interna. */
export function Portal() {
  const [queryClient] = useState(createQueryClient);
  const [router] = useState(() => createBrowserRouter(portalRoutes));
  return (
    <ThemeProvider theme={portalTheme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
