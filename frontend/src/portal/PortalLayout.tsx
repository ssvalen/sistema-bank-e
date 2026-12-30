import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { useQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useLocation } from 'react-router';
import { BrandMark } from '../layout/BrandMark';
import { color } from '../theme';
import { EmailLink, PhoneLink } from './Contact';
import { portalQueries } from './portalApi';
import { portalControls } from './portalTheme';
import { RequestProvider } from './RequestProvider';

const WIDTH = { width: '100%', maxWidth: 1040, mx: 'auto', px: { xs: 2, md: 3 } };

/** Marco del portal, sin barra lateral ni acceso del personal. */
export function PortalLayout() {
  const { data: info, isError } = useQuery(portalQueries.info);
  const { state } = useLocation();
  // Al volver del seguimiento se retoma el paso en que estaba la solicitud.
  const step: unknown = (state as { step?: unknown } | null)?.step;
  const contact = info?.contactPhone || info?.contactEmail;

  return (
    <RequestProvider>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          bgcolor: 'background.paper',
          fontSize: '1rem',
          ...portalControls,
        }}
      >
        <Link
          href="#contenido"
          sx={{
            position: 'fixed',
            left: 8,
            top: -80,
            zIndex: 'tooltip',
            p: 1.5,
            bgcolor: 'background.paper',
            '&:focus': { top: 8 },
          }}
        >
          Saltar al contenido
        </Link>
        <Box component="header" sx={{ bgcolor: color.indigo900, color: '#ffffff', displayPrint: 'none' }}>
          <Box
            sx={{
              ...WIDTH,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'stretch',
              justifyContent: 'space-between',
              columnGap: 3,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minHeight: 56, fontWeight: 650 }}>
              <BrandMark />
              <Box component="span" sx={{ overflowWrap: 'anywhere' }}>
                {info?.entityName ?? (isError && 'Gestión de préstamos')}
              </Box>
            </Box>
            <Box
              component="nav"
              aria-label="Portal"
              sx={{
                display: 'flex',
                width: { xs: '100%', sm: 'auto' },
                '& a': {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flex: { xs: 1, sm: 'none' },
                  minHeight: { xs: 48, sm: 56 },
                  px: 1.5,
                  color: color.indigo100,
                  fontWeight: 600,
                  textDecoration: 'none',
                  '&:hover': { color: '#ffffff', textDecoration: 'underline', textUnderlineOffset: '3px' },
                  '&:focus-visible': { outlineColor: color.sky200, outlineOffset: '-3px' },
                  '&[aria-current]': { color: '#ffffff', boxShadow: `inset 0 -3px ${color.sky400}` },
                },
              }}
            >
              <NavLink to="/solicitar" state={{ step }}>
                Solicitar préstamo
              </NavLink>
              <NavLink to="/seguimiento" state={{ step }}>
                Consultar solicitud
              </NavLink>
            </Box>
          </Box>
        </Box>
        <Box component="main" id="contenido" tabIndex={-1} sx={{ ...WIDTH, flex: 1, pt: { xs: 3, md: 4 }, pb: 8 }}>
          <Outlet />
        </Box>
        {info && contact && (
          <Box
            component="footer"
            sx={{ bgcolor: color.gray50, borderTop: 1, borderColor: 'divider', displayPrint: 'none' }}
          >
            <Box sx={{ ...WIDTH, display: 'flex', flexWrap: 'wrap', gap: '6px 28px', py: 2.5, overflowWrap: 'anywhere' }}>
              <b>{info.entityName}</b>
              {info.contactPhone && (
                <span>
                  Teléfono: <PhoneLink phone={info.contactPhone} />
                </span>
              )}
              {info.contactEmail && (
                <span>
                  Correo electrónico: <EmailLink email={info.contactEmail} />
                </span>
              )}
            </Box>
          </Box>
        )}
      </Box>
    </RequestProvider>
  );
}
