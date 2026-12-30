import ErrorOutlined from '@mui/icons-material/ErrorOutlined';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import KeyOutlined from '@mui/icons-material/KeyOutlined';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import WarningAmberOutlined from '@mui/icons-material/WarningAmberOutlined';
import type { IconComponent } from './icon';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import calendar from '../assets/calendario.svg';
import { color } from '../theme';

interface FullPageProps {
  icon: IconComponent;
  title: string;
  children: ReactNode;
}

/** Pantalla completa para lo que ocurre antes o después de usar la aplicación. */
function FullPage({ icon: Icon, title, children }: FullPageProps) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(280px, 5fr) 7fr' },
        gridTemplateRows: { xs: 'auto 1fr', md: 'auto' },
      }}
    >
      <Box
        component="header"
        sx={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 3,
          p: { xs: 3, md: 6 },
          bgcolor: color.indigo900,
          color: '#ffffff',
        }}
      >
        <Box component="img" src={calendar} alt="" sx={{ width: { xs: 240, md: 'min(420px, 100%)' } }} />
        <Typography
          sx={{
            fontSize: { xs: '1.5rem', md: '2.25rem' },
            fontWeight: 650,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
          }}
        >
          Gestión de préstamos
        </Typography>
      </Box>
      <Box
        component="main"
        sx={{
          alignSelf: { xs: 'start', md: 'center' },
          justifySelf: 'center',
          display: 'grid',
          gap: 2,
          width: 'min(460px, 100% - 48px)',
          py: { xs: 4, md: 6 },
        }}
      >
        <Icon sx={{ fontSize: 36, color: 'primary.main' }} />
        <Typography component="h1" variant="h1">
          {title}
        </Typography>
        {children}
      </Box>
    </Box>
  );
}

export function FullPageLoading({ label }: { label: string }) {
  return (
    <FullPage icon={KeyOutlined} title="Un momento">
      <Typography sx={{ color: 'text.secondary', fontSize: '1rem' }}>Se está preparando su sesión.</Typography>
      <Box role="status" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <CircularProgress size={16} aria-hidden="true" />
        <Typography>{label}</Typography>
      </Box>
    </FullPage>
  );
}

const ICONS = { error: ErrorOutlined, warning: WarningAmberOutlined, info: InfoOutlined, ended: ScheduleOutlined };

interface FullPageMessageProps {
  kind: keyof typeof ICONS;
  title: string;
  children: ReactNode;
  /** Avisos que acompañan al mensaje, antes de las acciones. */
  notices?: ReactNode;
  action?: ReactNode;
}

export function FullPageMessage({ kind, title, children, notices, action }: FullPageMessageProps) {
  return (
    <FullPage icon={ICONS[kind]} title={title}>
      <Typography role="alert" sx={{ color: 'text.secondary', fontSize: '1rem' }}>
        {children}
      </Typography>
      {notices}
      {action && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{action}</Box>}
    </FullPage>
  );
}
