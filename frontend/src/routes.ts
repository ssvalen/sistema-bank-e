import { Navigate, type RouteObject } from 'react-router';
import { createElement } from 'react';
import { ApplicationsTab } from './applications/ApplicationsTab';
import { ClientDataTab } from './clients/ClientDataTab';
import { ClientLayout } from './clients/ClientLayout';
import { ClientListPage } from './clients/ClientListPage';
import { EditClientPage, NewClientPage } from './clients/ClientFormPages';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage, RouteErrorPage } from './layout/MessagePages';
import { ClientLoansTab } from './loans/ClientLoansTab';
import { LoanPage } from './loans/LoanPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: RouteErrorPage,
    children: [
      { index: true, element: createElement(Navigate, { to: '/clientes', replace: true }) },
      { path: 'clientes', Component: ClientListPage },
      { path: 'clientes/nuevo', Component: NewClientPage },
      { path: 'clientes/:id/editar', Component: EditClientPage },
      {
        path: 'clientes/:id',
        Component: ClientLayout,
        children: [
          { index: true, Component: ClientDataTab },
          { path: 'solicitudes', Component: ApplicationsTab },
          { path: 'prestamos', Component: ClientLoansTab },
        ],
      },
      { path: 'prestamos/:id', Component: LoanPage },
      { path: '*', Component: NotFoundPage },
    ],
  },
];
