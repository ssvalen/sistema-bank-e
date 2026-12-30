import type {} from '@mui/x-date-pickers/themeAugmentation';
import { createTheme, type CSSObject, type Theme } from '@mui/material/styles';
import { esES } from '@mui/material/locale';

/** Fichas de color del diseño. El rojo queda para atraso, error y acciones que borran o rechazan. */
export const color = {
  indigo50: '#eff4fb',
  indigo100: '#dfe9f6',
  indigo300: '#94b3da',
  indigo400: '#5f8ac2',
  indigo600: '#21508f',
  indigo700: '#183d70',
  indigo900: '#102647',
  indigo950: '#0b1a33',
  gray50: '#f3f6fa',
  gray100: '#e9eef5',
  gray200: '#d5deea',
  gray300: '#b7c4d4',
  gray400: '#74859d',
  gray500: '#55657c',
  gray600: '#44546c',
  gray700: '#2d3c53',
  ink: '#0f1e36',
  sky100: '#e2f1fb',
  sky200: '#bfe0f7',
  sky400: '#6db6e6',
  red50: '#fdf1ef',
  red100: '#f9dfdb',
  red600: '#a3261d',
  red700: '#7d1a13',
  amber50: '#fff6e0',
  amber400: '#c98a12',
  amber800: '#5f3b00',
  teal50: '#e3f3f3',
  teal600: '#0e5a66',
  focus: '#1273c4',
} as const;

export const TOP_BAR_HEIGHT = 56;
/** Ancho del panel de cobro, que el préstamo deja libre a su lado. */
export const SIDE_PANEL_WIDTH = { md: 424, lg: 480 };

const focusRing: CSSObject = { outline: `3px solid ${color.focus}`, outlineOffset: 2 };
const phone = (theme: Theme) => theme.breakpoints.down('md');
const notice = (background: string, border: string, text: string): CSSObject => ({
  backgroundColor: background,
  borderColor: border,
  color: text,
  '& .MuiAlert-icon': { color: text },
});

// La etiqueta queda fija encima del campo, por eso el borde no deja hueco para ella.
const fieldBorder = (outline: string): CSSObject => ({
  [`& ${outline}`]: { top: 0, borderColor: color.gray400, '& legend': { display: 'none' } },
  [`&:hover ${outline}`]: { borderColor: color.ink },
  [`&.Mui-focused ${outline}`]: { borderColor: color.indigo600, borderWidth: 1 },
  '&.Mui-focused': { outline: `3px solid ${color.focus}` },
  [`&.Mui-error ${outline}`]: { borderColor: color.red600, borderWidth: 2 },
  [`&.Mui-disabled ${outline}`]: { borderColor: color.gray200 },
  '&.Mui-disabled': { backgroundColor: color.gray100 },
});

export const theme = createTheme(
  {
    palette: {
      primary: { main: color.indigo600, dark: color.indigo700, light: color.indigo400 },
      background: { default: color.gray50, paper: '#ffffff' },
      text: { primary: color.ink, secondary: color.gray600, disabled: color.gray500 },
      success: { main: color.teal600 },
      error: { main: color.red600, dark: color.red700 },
      warning: { main: color.amber400, dark: color.amber800, contrastText: color.ink },
      info: { main: color.indigo700 },
      divider: color.gray200,
    },
    shape: { borderRadius: 6 },
    typography: {
      fontFamily: '"Hanken Grotesk Variable", "Segoe UI", sans-serif',
      h1: { fontSize: '1.5rem', fontWeight: 650, lineHeight: 1.25, letterSpacing: '-0.012em', textWrap: 'balance' },
      h2: { fontSize: '1rem', fontWeight: 650, lineHeight: 1.25, letterSpacing: 0 },
      h3: { fontSize: '0.875rem', fontWeight: 650, lineHeight: 1.25, letterSpacing: 0 },
      body1: { fontSize: '0.875rem', lineHeight: 1.45, letterSpacing: 0 },
      body2: { fontSize: '0.8125rem', lineHeight: 1.45, letterSpacing: 0 },
      button: { fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.25, letterSpacing: 0, textTransform: 'none' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: { scrollPaddingTop: TOP_BAR_HEIGHT + 16 },
          body: { fontVariantNumeric: 'tabular-nums' },
          // El navegador da otra fuente a los botones y campos nativos.
          'button, input, select, textarea': { font: 'inherit', letterSpacing: 'inherit' },
          '::selection': { background: color.indigo600, color: '#ffffff' },
          ':focus-visible': focusRing,
          '[tabindex="-1"]:focus': { outline: 0 },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': { transitionDuration: '0.01ms !important' },
          },
        },
      },
      MuiButtonBase: {
        defaultProps: { disableRipple: true },
        styleOverrides: { root: { font: 'inherit', '&.Mui-focusVisible': focusRing } },
      },
      MuiLink: { styleOverrides: { root: { textUnderlineOffset: '3px', textDecorationThickness: '1px' } } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: ({ theme: current }) => ({
            minHeight: 36,
            padding: '6px 14px',
            whiteSpace: 'nowrap',
            [phone(current)]: { minHeight: 44 },
            '&.Mui-disabled': { backgroundColor: color.gray100, borderColor: color.gray200, color: color.gray500 },
            variants: [
              {
                props: { size: 'small' },
                style: {
                  minHeight: 30,
                  padding: '4px 10px',
                  fontSize: '0.8125rem',
                  [phone(current)]: { minHeight: 44, padding: '6px 14px', fontSize: '0.875rem' },
                },
              },
              {
                props: { variant: 'outlined' },
                style: {
                  borderColor: color.gray400,
                  backgroundColor: '#ffffff',
                  '&:hover': { backgroundColor: color.indigo50, borderColor: color.indigo600 },
                },
              },
              {
                props: { variant: 'outlined', color: 'error' },
                style: {
                  borderColor: color.red600,
                  '&:hover': { backgroundColor: color.red50, borderColor: color.red600 },
                },
              },
              { props: { variant: 'text' }, style: { '&.Mui-disabled': { backgroundColor: 'transparent' } } },
              { props: { variant: 'text', color: 'primary' }, style: { '&:hover': { backgroundColor: color.indigo100 } } },
            ],
          }),
        },
      },
      MuiPaper: { styleOverrides: { rounded: { borderRadius: 10 } } },
      MuiFormLabel: {
        styleOverrides: {
          root: { color: color.ink, '&.Mui-focused, &.Mui-error': { color: color.ink } },
          // Se señalan los campos opcionales, no los obligatorios.
          asterisk: { display: 'none' },
        },
      },
      MuiInputLabel: {
        defaultProps: { shrink: true },
        styleOverrides: {
          root: {
            position: 'static',
            transform: 'none',
            maxWidth: '100%',
            marginBottom: 5,
            padding: 0,
            fontSize: '0.875rem',
            fontWeight: 600,
            lineHeight: 1.45,
            whiteSpace: 'normal',
            pointerEvents: 'auto',
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme: current }) => ({
            backgroundColor: '#ffffff',
            minHeight: 40,
            ...fieldBorder('.MuiOutlinedInput-notchedOutline'),
            [phone(current)]: { minHeight: 44, fontSize: '1rem' },
            variants: [{ props: { multiline: true }, style: { padding: '9px 11px', '& textarea': { padding: 0 } } }],
          }),
          input: { padding: '8px 11px', '&::placeholder': { color: color.gray600, opacity: 1 } },
        },
      },
      MuiPickersOutlinedInput: {
        styleOverrides: {
          root: ({ theme: current }) => ({
            backgroundColor: '#ffffff',
            minHeight: 40,
            padding: '0 11px',
            ...fieldBorder('.MuiPickersOutlinedInput-notchedOutline'),
            '& .MuiPickersInputBase-sectionsContainer': { padding: '8px 0' },
            [phone(current)]: { minHeight: 44, fontSize: '1rem' },
          }),
        },
      },
      MuiFormHelperText: {
        styleOverrides: {
          root: {
            margin: '5px 0 0',
            fontSize: '0.8125rem',
            color: color.gray600,
            '&.Mui-error': { color: color.red600, fontWeight: 550, fontSize: '0.875rem' },
          },
        },
      },
      MuiMenuItem: { styleOverrides: { root: { fontSize: '0.875rem' } } },
      MuiMenu: { styleOverrides: { paper: { borderRadius: 6 } } },
      MuiTabs: { styleOverrides: { indicator: { height: 3 } } },
      MuiTab: {
        styleOverrides: {
          root: ({ theme: current }) => ({
            minWidth: 0,
            minHeight: 42,
            padding: '9px 14px',
            borderRadius: '4px 4px 0 0',
            color: color.gray600,
            '&:hover': { backgroundColor: color.indigo50 },
            '&.Mui-selected': { color: color.indigo700 },
            // Las pestañas recortan lo que sobresale, por eso el foco va por dentro.
            '&.Mui-focusVisible': { outlineOffset: -3 },
            [phone(current)]: { flex: 1, minHeight: 44, maxWidth: 'none' },
          }),
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: ({ theme: current }) => ({
            padding: '9px 10px',
            borderColor: color.gray200,
            '&:first-of-type': { paddingLeft: 18 },
            '&:last-of-type': { paddingRight: 18 },
            [current.breakpoints.between('md', 'lg')]: {
              paddingInline: 7,
              '&:first-of-type': { paddingLeft: 14 },
              '&:last-of-type': { paddingRight: 14 },
            },
          }),
          head: {
            paddingBlock: 7,
            backgroundColor: color.gray100,
            borderColor: color.gray300,
            color: color.gray700,
            fontSize: '0.8125rem',
            fontWeight: 600,
            whiteSpace: 'nowrap',
          },
          body: { fontSize: '0.875rem' },
          footer: {
            borderTop: `1px solid ${color.gray400}`,
            borderBottom: 0,
            backgroundColor: color.gray50,
            color: color.ink,
            fontSize: '0.875rem',
            fontWeight: 700,
          },
        },
      },
      MuiTable: {
        styleOverrides: {
          root: {
            '& caption': {
              captionSide: 'top',
              padding: '0 0 8px',
              color: color.ink,
              fontSize: '0.875rem',
              fontWeight: 650,
            },
          },
        },
      },
      MuiTableRow: { styleOverrides: { root: { '&.MuiTableRow-hover:hover': { backgroundColor: color.indigo50 } } } },
      MuiAlert: {
        styleOverrides: {
          root: {
            padding: '6px 14px',
            fontSize: '0.875rem',
            variants: [
              { props: { variant: 'standard' }, style: { border: '1px solid' } },
              {
                props: { variant: 'standard', severity: 'error' },
                style: notice(color.red50, color.red600, color.red700),
              },
              {
                props: { variant: 'standard', severity: 'warning' },
                style: notice(color.amber50, color.amber400, color.amber800),
              },
              {
                props: { variant: 'standard', severity: 'info' },
                style: notice(color.sky100, color.indigo400, color.indigo700),
              },
              {
                props: { variant: 'standard', severity: 'success' },
                style: notice(color.teal50, color.teal600, color.teal600),
              },
            ],
          },
          icon: { fontSize: 20, marginRight: 10 },
        },
      },
      MuiAlertTitle: { styleOverrides: { root: { fontSize: '0.875rem', fontWeight: 650 } } },
      MuiBackdrop: {
        styleOverrides: { root: { backgroundColor: 'rgb(11 26 51 / 0.45)' }, invisible: { backgroundColor: 'transparent' } },
      },
      MuiToggleButtonGroup: { styleOverrides: { root: { backgroundColor: '#ffffff' } } },
      MuiToggleButton: {
        styleOverrides: {
          root: ({ theme: current }) => ({
            minHeight: 32,
            padding: '4px 11px',
            borderColor: color.gray400,
            color: color.gray600,
            fontSize: '0.875rem',
            fontWeight: 550,
            lineHeight: 1.2,
            textTransform: 'none',
            '&:hover': { backgroundColor: color.indigo50 },
            '&.Mui-selected, &.Mui-selected:hover': {
              backgroundColor: color.indigo100,
              color: color.indigo700,
              fontWeight: 650,
              boxShadow: `inset 0 -2px ${color.indigo600}`,
            },
            '&.Mui-focusVisible': { zIndex: 1 },
            [phone(current)]: { flex: 1, minHeight: 44, padding: '4px 6px', fontSize: '0.8125rem' },
          }),
        },
      },
      MuiDialog: { styleOverrides: { paper: { boxShadow: '0 16px 44px rgb(15 30 54 / 0.24)' } } },
      MuiDialogTitle: {
        styleOverrides: { root: { padding: '18px 24px 14px', fontSize: '1.25rem', fontWeight: 650, lineHeight: 1.25 } },
      },
      MuiDialogContentText: { styleOverrides: { root: { color: color.ink, maxWidth: '65ch' } } },
      MuiDialogActions: {
        styleOverrides: {
          root: ({ theme: current }) => ({
            padding: '14px 24px',
            borderTop: `1px solid ${color.gray200}`,
            [phone(current)]: { padding: '14px 16px', '& > .MuiButton-root': { flex: 1, whiteSpace: 'normal' } },
          }),
        },
      },
      MuiTooltip: {
        styleOverrides: { tooltip: { backgroundColor: color.indigo950, fontSize: '0.8125rem', padding: '6px 10px' } },
      },
      MuiSkeleton: { styleOverrides: { root: { backgroundColor: color.gray200 } } },
    },
  },
  esES,
);
