import InboxOutlined from '@mui/icons-material/InboxOutlined';
import KeyOutlined from '@mui/icons-material/KeyOutlined';
import LayersOutlined from '@mui/icons-material/LayersOutlined';
import LogoutOutlined from '@mui/icons-material/LogoutOutlined';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import ViewSidebarOutlined from '@mui/icons-material/ViewSidebarOutlined';
import Box from '@mui/material/Box';
import ButtonBase, { type ButtonBaseProps } from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Fragment, type ElementType } from 'react';
import { Link, useLocation } from 'react-router';
import type { InboxSearch } from '../api/endpoints';
import { queries } from '../api/queries';
import { session } from '../auth/session';
import { useCurrentUser } from '../auth/user';
import type { IconComponent } from '../shared/icon';
import { ROLE_LABEL } from '../shared/labels';
import { color, TOP_BAR_HEIGHT } from '../theme';
import { BrandMark } from './BrandMark';

interface Section {
  to: string;
  label: string;
  icon: IconComponent;
  pages: RegExp;
}

const CLIENTS: Section = {
  to: '/clientes',
  label: 'Clientes',
  icon: PeopleOutlined,
  pages: /^\/(clientes|prestamos)(\/|$)/,
};
const INBOX: Section = {
  to: '/solicitudes',
  label: 'Solicitudes',
  icon: InboxOutlined,
  pages: /^\/solicitudes(\/|$)/,
};
const PRODUCTS: Section = {
  to: '/modelos',
  label: 'Modelos de préstamo',
  icon: LayersOutlined,
  pages: /^\/modelos(\/|$)/,
};

// Solo interesan los contadores, que cubren todo el buzón.
const COUNTS: InboxSearch = { assignment: 'ALL', sort: 'CREATED', direction: 'ASC', page: 0, size: 1 };

interface SideMenuProps {
  /** Muestra solo los iconos. El nombre queda para lectores de pantalla y al pasar o enfocar. */
  compact: boolean;
  toggleLabel: string;
  onToggle: () => void;
  onNavigate?: () => void;
  password: { changePassword: () => void; isPending: boolean };
}

/** Secciones de la aplicación y opciones de la persona que la usa. */
export function SideMenu({ compact, toggleLabel, onToggle, onNavigate, password }: SideMenuProps) {
  const user = useCurrentUser();
  const { pathname } = useLocation();
  const { data: inbox } = useQuery({ ...queries.inbox(COUNTS), enabled: user.canManage });
  // Cada rol ve lo que le toca atender, lo suyo o lo que falta por asignar.
  const waiting =
    inbox &&
    (user.canSupervise
      ? { value: inbox.counts.unassigned, meaning: 'sin asignar' }
      : { value: inbox.counts.mine, meaning: 'asignadas a usted' });
  const groups = [
    { title: 'Operación', sections: user.canManage ? [CLIENTS, INBOX] : [CLIENTS] },
    ...(user.canSupervise ? [{ title: 'Administración', sections: [PRODUCTS] }] : []),
  ];
  const roles = user.roles.map((role) => ROLE_LABEL[role]).join(', ');

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        px: 1.25,
        pb: 1.25,
        overflowY: 'auto',
        bgcolor: color.indigo900,
        color: '#ffffff',
        '& :focus-visible, & .Mui-focusVisible': { outlineColor: `${color.sky200} !important` },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: compact ? 'center' : 'space-between',
          gap: 1,
          minHeight: TOP_BAR_HEIGHT,
          pl: compact ? 0 : 1,
          mb: 1,
        }}
      >
        {!compact && (
          <Box
            component={Link}
            to="/clientes"
            onClick={onNavigate}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              color: 'inherit',
              fontWeight: 650,
              whiteSpace: 'nowrap',
              textDecoration: 'none',
            }}
          >
            <BrandMark />
            Gestión de préstamos
          </Box>
        )}
        <Tooltip title={toggleLabel} placement="right">
          <ButtonBase
            aria-expanded={!compact}
            onClick={onToggle}
            sx={{
              flex: 'none',
              width: { xs: 44, md: 36 },
              height: { xs: 44, md: 36 },
              borderRadius: '6px',
              '&:hover': { bgcolor: 'rgb(255 255 255 / 0.12)' },
            }}
          >
            <ViewSidebarOutlined fontSize="small" sx={{ transform: 'scaleX(-1)' }} />
          </ButtonBase>
        </Tooltip>
      </Box>

      <Box component="nav" aria-label="Secciones">
        {groups.map(({ title, sections }) => (
          <Fragment key={title}>
            {!compact && (
              <Typography variant="body2" sx={{ px: 1.25, pt: 1.5, pb: 0.5, color: color.indigo300, fontWeight: 600 }}>
                {title}
              </Typography>
            )}
            {sections.map((section) => (
              <MenuEntry
                key={section.to}
                component={Link}
                to={section.to}
                icon={section.icon}
                label={section.label}
                count={section === INBOX ? waiting : undefined}
                compact={compact}
                aria-current={pathname === section.to ? 'page' : section.pages.test(pathname) ? 'true' : undefined}
                onClick={onNavigate}
              />
            ))}
          </Fragment>
        ))}
      </Box>

      <Box sx={{ mt: 'auto', pt: 1.25, borderTop: '1px solid rgb(255 255 255 / 0.18)' }}>
        <Tooltip title={compact ? `${user.displayName}, ${roles}` : ''} placement="right">
          <Box
            role={compact ? 'img' : undefined}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: compact ? 'center' : undefined,
              gap: 1.5,
              px: compact ? 0 : 1.25,
              pt: 0.5,
              pb: 1,
              lineHeight: 1.3,
            }}
          >
            <PersonOutlined fontSize="small" />
            {!compact && (
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Box sx={{ fontWeight: 650 }}>{user.displayName}</Box>
                <Box sx={{ color: color.indigo300, fontSize: '0.8125rem' }}>{roles}</Box>
              </Box>
            )}
          </Box>
        </Tooltip>
        <MenuEntry
          icon={KeyOutlined}
          label="Cambiar contraseña"
          compact={compact}
          disabled={password.isPending}
          busy={password.isPending}
          onClick={password.changePassword}
        />
        <MenuEntry
          icon={LogoutOutlined}
          label="Cerrar sesión"
          compact={compact}
          onClick={() => void session.logout()}
        />
      </Box>
    </Box>
  );
}

interface MenuEntryProps extends ButtonBaseProps {
  icon: IconComponent;
  label: string;
  compact: boolean;
  busy?: boolean;
  /** Cantidad pendiente y lo que significa. */
  count?: { value: number; meaning: string };
  component?: ElementType;
  to?: string;
}

function MenuEntry({ icon: Icon, label, compact, busy, count, ...props }: MenuEntryProps) {
  const pending = count && count.value > 0 ? count : undefined;
  const fullLabel = pending ? `${label}, ${pending.value} ${pending.meaning}` : label;
  return (
    <Tooltip title={compact && !props.disabled ? fullLabel : ''} placement="right">
      <ButtonBase
        {...props}
        aria-label={compact || pending ? fullLabel : undefined}
        sx={{
          display: 'flex',
          justifyContent: compact ? 'center' : 'flex-start',
          gap: 1.5,
          width: '100%',
          minHeight: { xs: 46, md: 40 },
          px: compact ? 0 : 1.25,
          borderRadius: '6px',
          color: '#e6eef9',
          fontSize: '0.875rem',
          fontWeight: 550,
          textAlign: 'left',
          '&:hover': { bgcolor: 'rgb(255 255 255 / 0.1)' },
          '&[aria-current]': { bgcolor: color.sky200, color: color.indigo950, fontWeight: 650 },
        }}
      >
        {busy ? <CircularProgress size={20} color="inherit" aria-hidden="true" /> : <Icon fontSize="small" />}
        {!compact && label}
        {!compact && pending && (
          <Box component="span" sx={{ ml: 'auto', fontSize: '0.8125rem', fontWeight: 650 }}>
            {pending.value}
          </Box>
        )}
      </ButtonBase>
    </Tooltip>
  );
}
