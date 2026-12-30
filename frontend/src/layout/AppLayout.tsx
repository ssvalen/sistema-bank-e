import Logout from '@mui/icons-material/Logout';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link as RouterLink, Outlet } from 'react-router';
import { session } from '../auth/session';
import { useCurrentUser } from '../auth/user';
import { INITIAL_CLIENT_SEARCH, type ClientListContext } from '../clients/clientList';
import { UnresolvedPayments } from '../payments/UnresolvedPayments';
import { ROLE_LABEL } from '../shared/labels';
import { NotificationsProvider } from './NotificationsProvider';
import { UserMenu } from './UserMenu';

export function AppLayout() {
  const user = useCurrentUser();
  // Se conserva en memoria, no en la dirección, porque puede contener datos personales.
  const [search, setSearch] = useState(INITIAL_CLIENT_SEARCH);

  return (
    <NotificationsProvider>
      <Link
        href="#contenido"
        sx={{
          position: 'absolute',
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
      <AppBar position="static" elevation={0} component="header">
        <Toolbar sx={{ gap: 2 }}>
          <Link
            component={RouterLink}
            to="/clientes"
            color="inherit"
            underline="none"
            sx={{ fontSize: '1.125rem', fontWeight: 700, flexGrow: 1 }}
          >
            Gestión de préstamos
          </Link>
          <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
            <Typography sx={{ fontWeight: 500, lineHeight: 1.3 }}>{user.displayName}</Typography>
            <Typography variant="body2" sx={{ lineHeight: 1.3 }}>
              {user.roles.map((role) => ROLE_LABEL[role]).join(', ')}
            </Typography>
          </Box>
          <UserMenu />
          <Button color="inherit" startIcon={<Logout />} onClick={() => void session.logout()}>
            Cerrar sesión
          </Button>
        </Toolbar>
      </AppBar>
      <Container component="main" id="contenido" tabIndex={-1} sx={{ py: { xs: 2.5, sm: 4 }, outline: 'none' }}>
        <UnresolvedPayments />
        <Outlet context={{ search, setSearch } satisfies ClientListContext} />
      </Container>
    </NotificationsProvider>
  );
}
