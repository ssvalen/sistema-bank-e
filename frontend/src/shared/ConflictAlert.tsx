import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

interface ConflictAlertProps {
  message: string;
  onReload: () => void;
}

/** El registro cambió mientras se editaba. Conserva lo escrito hasta que la persona decide recargar. */
export function ConflictAlert({ message, onReload }: ConflictAlertProps) {
  return (
    <Alert severity="warning">
      <AlertTitle>{message}</AlertTitle>
      Al recargar se descarta lo que escribió aquí.
      <Box sx={{ mt: 1 }}>
        <Button variant="outlined" size="small" onClick={onReload}>
          Descartar y recargar
        </Button>
      </Box>
    </Alert>
  );
}
