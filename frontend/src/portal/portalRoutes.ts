import { createElement } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { PortalError } from './PortalMessage';
import { PortalLayout } from './PortalLayout';
import { RequestPage } from './RequestPage';
import { TrackingPage } from './TrackingPage';

export const portalRoutes: RouteObject[] = [
  {
    Component: PortalLayout,
    ErrorBoundary: PortalError,
    children: [
      { path: '/solicitar', Component: RequestPage },
      { path: '/seguimiento', Component: TrackingPage },
      { path: '/solicitar/*', element: createElement(Navigate, { to: '/solicitar', replace: true }) },
      { path: '/seguimiento/*', element: createElement(Navigate, { to: '/seguimiento', replace: true }) },
    ],
  },
];
