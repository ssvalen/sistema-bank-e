import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import { esES } from '@mui/material/locale';

const theme = createTheme({}, esES);

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Typography component="h1" variant="h4">
        Gestión de préstamos
      </Typography>
    </ThemeProvider>
  );
}
