import ChevronLeft from '@mui/icons-material/ChevronLeft';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import { Fragment, useContext } from 'react';
import { createPortal } from 'react-dom';
import { Link as RouterLink } from 'react-router';
import { color } from '../theme';
import { TrailSlot } from './trailSlot';

export interface Crumb {
  label: string;
  to: string;
}

interface TrailProps {
  parents?: Crumb[];
  current: string;
}

const CLIPPED = { overflow: 'hidden', textOverflow: 'ellipsis', py: 0.5, minWidth: 0 };

/** Ruta de navegación. En teléfono solo queda el enlace al nivel anterior. */
export function Trail({ parents = [], current }: TrailProps) {
  const slot = useContext(TrailSlot);
  if (!slot) return null;
  return createPortal(
    <Box component="nav" aria-label="Ruta">
      <Box
        component="ol"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.75, m: 0, p: 0, listStyle: 'none', whiteSpace: 'nowrap' }}
      >
        {parents.map(({ label, to }, index) => (
          <Fragment key={to}>
            <Box
              component="li"
              sx={{ minWidth: 0, display: { xs: index === parents.length - 1 ? 'flex' : 'none', md: 'flex' } }}
            >
              <Link
                component={RouterLink}
                to={to}
                underline="hover"
                color="inherit"
                sx={{
                  ...CLIPPED,
                  display: 'flex',
                  alignItems: 'center',
                  py: { xs: 1.5, md: 0.5 },
                  color: { md: 'primary.main' },
                }}
              >
                <ChevronLeft sx={{ display: { md: 'none' } }} />
                <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {label}
                </Box>
              </Link>
            </Box>
            <Box component="li" aria-hidden="true" sx={{ display: { xs: 'none', md: 'block' }, color: color.gray500 }}>
              /
            </Box>
          </Fragment>
        ))}
        <Box component="li" sx={{ minWidth: 0, display: { xs: parents.length > 0 ? 'none' : 'flex', md: 'flex' } }}>
          <Box component="span" aria-current="page" sx={{ ...CLIPPED, fontWeight: 600 }}>
            {current}
          </Box>
        </Box>
      </Box>
    </Box>,
    slot,
  );
}
