import { createElement } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { ClientListPage } from './clients/ClientListPage';
import { AppLayout } from './layout/AppLayout';
import { lazyPage } from './layout/lazyPage';
import { NotFoundPage, RouteErrorPage } from './layout/MessagePages';
import { PageErrorBoundary } from './layout/PageErrorBoundary';

const clientForms = () => import('./clients/ClientFormPages');

const page = (path: string, load: Parameters<typeof lazyPage>[0]) => ({
  path,
  Component: lazyPage(load),
  ErrorBoundary: PageErrorBoundary,
});

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: RouteErrorPage,
    children: [
      { index: true, element: createElement(Navigate, { to: '/clientes', replace: true }) },
      { path: 'clientes', Component: ClientListPage, ErrorBoundary: PageErrorBoundary },
      page('clientes/nuevo', () => clientForms().then((module) => module.NewClientPage)),
      page('clientes/:id/editar', () => clientForms().then((module) => module.EditClientPage)),
      {
        ...page('clientes/:id', () => import('./clients/ClientLayout').then((module) => module.ClientLayout)),
        children: [
          {
            index: true,
            Component: lazyPage(() => import('./clients/ClientDataTab').then((module) => module.ClientDataTab)),
            ErrorBoundary: PageErrorBoundary,
          },
          page('solicitudes', () =>
            import('./applications/ApplicationsTab').then((module) => module.ApplicationsTab),
          ),
          page('prestamos', () => import('./loans/ClientLoansTab').then((module) => module.ClientLoansTab)),
        ],
      },
      page('solicitudes', () => import('./applications/InboxPage').then((module) => module.InboxPage)),
      page('solicitudes/:id', () =>
        import('./applications/ApplicationPage').then((module) => module.ApplicationPage),
      ),
      page('modelos', () => import('./products/ProductsPage').then((module) => module.ProductsPage)),
      page('prestamos/:id', () => import('./loans/LoanPage').then((module) => module.LoanPage)),
      { path: '*', Component: NotFoundPage },
    ],
  },
];
