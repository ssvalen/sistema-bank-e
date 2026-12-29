import { createTheme } from '@mui/material/styles';
import { esES } from '@mui/material/locale';
import { esES as datePickersEsES } from '@mui/x-date-pickers/locales';

declare module '@mui/material/styles' {
  interface Palette {
    warningSoft: string;
  }
  interface PaletteOptions {
    warningSoft?: string;
  }
}

export const theme = createTheme(
  {
    palette: {
      primary: { main: '#17475a', dark: '#0f3341', light: '#3d6e81' },
      background: { default: '#f3f5f6', paper: '#ffffff' },
      text: { primary: '#18242a', secondary: '#4d5d65' },
      success: { main: '#1f6b43' },
      error: { main: '#a82a22' },
      warning: { main: '#8a5300' },
      info: { main: '#1d5a8a' },
      divider: '#d3dade',
      warningSoft: '#fdf4e3',
    },
    shape: { borderRadius: 6 },
    typography: {
      h1: { fontSize: '1.625rem', fontWeight: 700, lineHeight: 1.25 },
      h2: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.3 },
      h3: { fontSize: '1rem', fontWeight: 700, lineHeight: 1.4 },
      button: { textTransform: 'none', fontWeight: 500 },
    },
    components: {
      MuiCssBaseline: { styleOverrides: { body: { fontVariantNumeric: 'tabular-nums' } } },
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { minHeight: 40 } } },
      MuiTableCell: {
        styleOverrides: { head: { fontWeight: 700, color: '#4d5d65' }, root: { paddingBlock: 10, borderColor: '#d3dade' } },
      },
      MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.25rem', fontWeight: 700 } } },
      MuiDialogActions: { styleOverrides: { root: { padding: '12px 24px 20px' } } },
    },
  },
  esES,
  datePickersEsES,
);
