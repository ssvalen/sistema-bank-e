import MenuOutlined from '@mui/icons-material/MenuOutlined';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { INITIAL_CLIENT_SEARCH, type ClientListContext } from '../clients/clientList';
import { UnresolvedPayments } from '../payments/UnresolvedPayments';
import { TrailSlot } from '../shared/trailSlot';
import { color, TOP_BAR_HEIGHT } from '../theme';
import { ClientSearch } from './ClientSearch';
import { NotificationsProvider } from './NotificationsProvider';
import { SideMenu } from './SideMenu';
import { usePasswordChange } from './usePasswordChange';

const OPEN_WIDTH = 248;
const COMPACT_WIDTH = 64;

export function AppLayout() {
  return (
    <NotificationsProvider>
      <Frame />
    </NotificationsProvider>
  );
}

/** Marco común con la barra lateral, la barra superior y el contenido de la página. */
function Frame() {
  const { breakpoints } = useTheme();
  const wide = useMediaQuery(breakpoints.up('lg'), { noSsr: true });
  const narrow = useMediaQuery(breakpoints.down('md'), { noSsr: true });
  const [collapsed, setCollapsed] = useState(false);
  const [unfolded, setUnfolded] = useState(false);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // Se conserva en memoria, no en la dirección, porque puede contener datos personales.
  const [search, setSearch] = useState(INITIAL_CLIENT_SEARCH);
  const [dense, setDense] = useState(false);
  const { pathname } = useLocation();
  const password = usePasswordChange();
  const compact = !wide || collapsed;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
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
      {!narrow && (
        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            flex: 'none',
            width: compact ? COMPACT_WIDTH : OPEN_WIDTH,
            height: '100vh',
          }}
        >
          <SideMenu
            compact={compact}
            toggleLabel={compact ? 'Desplegar menú' : 'Plegar menú'}
            onToggle={() => (wide ? setCollapsed(!collapsed) : setUnfolded(true))}
            password={password}
          />
        </Box>
      )}
      {!wide && (
        <Drawer
          open={unfolded}
          onClose={() => setUnfolded(false)}
          slotProps={{ paper: { 'aria-label': 'Menú', sx: { width: 'min(304px, 86vw)', border: 0 } } }}
        >
          <SideMenu
            compact={false}
            toggleLabel="Cerrar menú"
            onToggle={() => setUnfolded(false)}
            onNavigate={() => setUnfolded(false)}
            password={password}
          />
        </Drawer>
      )}
      <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 'appBar',
            display: 'flex',
            flex: 'none',
            alignItems: 'center',
            gap: { xs: 0.5, md: 2 },
            height: TOP_BAR_HEIGHT,
            px: { xs: 0.5, md: 2.5, lg: 3.5 },
            bgcolor: { xs: color.indigo900, md: 'background.paper' },
            color: { xs: '#ffffff', md: 'text.primary' },
            borderBottom: { md: `1px solid ${color.gray200}` },
          }}
        >
          {narrow && (
            <IconButton color="inherit" aria-label="Abrir menú" onClick={() => setUnfolded(true)} sx={{ p: 1.25 }}>
              <MenuOutlined />
            </IconButton>
          )}
          <Box ref={setSlot} sx={{ flex: 1, minWidth: 0 }} />
          {/* El listado ya tiene su propio buscador. */}
          {pathname !== '/clientes' && <ClientSearch key={pathname} />}
        </Box>
        <Box
          component="main"
          id="contenido"
          tabIndex={-1}
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            alignContent: 'start',
            gap: { xs: 2, md: 2.5 },
            width: '100%',
            maxWidth: 1480,
            px: { xs: 2, md: 2.5, lg: 3.5 },
            pt: { xs: 2.25, md: 2.75 },
            pb: { xs: 11, md: 7 },
          }}
        >
          <TrailSlot value={slot}>
            <UnresolvedPayments />
            <Outlet context={{ search, setSearch, dense, setDense } satisfies ClientListContext} />
          </TrailSlot>
        </Box>
      </Box>
    </Box>
  );
}
