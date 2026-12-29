import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import { FullPageMessage } from '../shared/FullPage';
import { PageHeader } from '../shared/PageHeader';

export function NotFoundPage() {
  return (
    <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
      <PageHeader title="Página no encontrada" />
      <Typography>La dirección no existe o el registro ya no está disponible.</Typography>
      <Button component={Link} to="/clientes" variant="contained">
        Ir a clientes
      </Button>
    </Stack>
  );
}

export function NoPermission() {
  return <Typography role="alert">Su rol no permite usar esta sección.</Typography>;
}

export function RouteErrorPage() {
  return (
    <FullPageMessage
      severity="error"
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
