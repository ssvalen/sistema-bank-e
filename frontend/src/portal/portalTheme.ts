import { createTheme } from '@mui/material/styles';
import { theme } from '../theme';

/** El portal usa letra más grande que la aplicación interna, porque sus visitantes la usan una sola vez. */
export const portalTheme = createTheme(theme, {
  typography: {
    h1: { fontSize: '1.75rem', [theme.breakpoints.down('md')]: { fontSize: '1.5rem' } },
    h2: { fontSize: '1.125rem' },
    body1: { fontSize: '1rem', lineHeight: 1.5 },
    body2: { fontSize: '0.9375rem' },
  },
});

/** Controles de 48 px y textos de los campos acordes con la letra del portal. */
export const portalControls = {
  '& .MuiButton-root': { minHeight: 48, px: 2.5, fontSize: '1rem' },
  '& .MuiInputBase-root': { minHeight: 48, fontSize: '1rem' },
  '& .MuiInputLabel-root, & .MuiFormLabel-root': { fontSize: '1rem !important' },
  '& .MuiFormHelperText-root': { fontSize: '0.9375rem' },
  '& .MuiAlert-root, & .MuiAlertTitle-root': { fontSize: '1rem' },
} as const;
