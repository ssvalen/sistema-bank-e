import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import Typography from '@mui/material/Typography';
import { useEffect, type ReactNode, type Ref } from 'react';
import { color, SIDE_PANEL_WIDTH } from '../theme';
import { recoverFocus } from './pageTitle';

interface SidePanelProps {
  titleId: string;
  children: ReactNode;
  onClose: (reason: 'backdropClick' | 'escapeKeyDown') => void;
  /** Deja ver la página de fondo, que se estrecha para no quedar tapada. */
  beside?: boolean;
  className?: string;
}

/** Panel modal a la derecha. En teléfono ocupa toda la pantalla. */
export function SidePanel({ titleId, children, onClose, beside = false, className }: SidePanelProps) {
  // Al terminar una operación puede haber desaparecido el botón que abrió el panel.
  useEffect(() => () => queueMicrotask(recoverFocus), []);

  return (
    <Drawer
      open
      anchor="right"
      className={className}
      onClose={(_, reason) => onClose(reason)}
      slotProps={{
        paper: {
          'aria-labelledby': titleId,
          sx: { width: beside ? { xs: '100%', ...SIDE_PANEL_WIDTH } : 'min(560px, 100%)', border: 0 },
        },
        backdrop: { sx: beside ? { bgcolor: { md: 'rgb(11 26 51 / 0.1)' } } : undefined },
      }}
    >
      {children}
    </Drawer>
  );
}

interface SidePanelHeaderProps {
  id: string;
  title: string;
  subtitle?: string;
  ref?: Ref<HTMLHeadingElement>;
}

export function SidePanelHeader({ id, title, subtitle, ref }: SidePanelHeaderProps) {
  return (
    <Box
      className="no-imprimir"
      sx={{ px: { xs: 2, md: 3 }, pt: 2.25, pb: 1.75, borderBottom: 1, borderColor: 'divider' }}
    >
      <Typography component="h2" variant="h2" id={id} ref={ref} tabIndex={-1} sx={{ fontSize: '1.25rem' }}>
        {title}
      </Typography>
      {subtitle && <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>{subtitle}</Typography>}
    </Box>
  );
}

export function SidePanelBody({ children }: { children: ReactNode }) {
  return (
    <Box
      className="cuerpo-panel"
      sx={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        // Cada bloque conserva su alto y es el panel el que se desplaza.
        gridAutoRows: 'max-content',
        alignContent: 'start',
        gap: 2.25,
        px: { xs: 2, md: 3 },
        pt: 2.25,
        pb: 3,
        overflowY: 'auto',
      }}
    >
      {children}
    </Box>
  );
}

export function SidePanelActions({ children }: { children: ReactNode }) {
  return (
    <Box
      className="no-imprimir"
      sx={{
        display: 'flex',
        justifyContent: 'flex-end',
        gap: 1,
        px: { xs: 2, md: 3 },
        py: 1.75,
        borderTop: `1px solid ${color.gray200}`,
        '& > .MuiButton-root': { flex: { xs: 1, md: 'none' }, whiteSpace: 'normal' },
      }}
    >
      {children}
    </Box>
  );
}
