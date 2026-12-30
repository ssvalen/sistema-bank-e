import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useEffect, type ReactNode } from 'react';
import { PAGE_TITLE_ID } from './pageTitle';
import { Trail, type Crumb } from './Trail';

interface PageHeaderProps {
  title: string;
  documentTitle?: string;
  parents?: Crumb[];
  /** Nombre corto en la ruta; por defecto, el título. */
  crumb?: string;
  /** Datos que acompañan al título. */
  children?: ReactNode;
  actions?: ReactNode;
}

/** Título de la página, su ruta y sus acciones. */
export function PageHeader({
  title,
  documentTitle = title,
  parents,
  crumb = title,
  children,
  actions,
}: PageHeaderProps) {
  useEffect(() => {
    document.title = `${documentTitle} - Gestión de préstamos`;
  }, [documentTitle]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        gap: '12px 24px',
      }}
    >
      <Trail parents={parents} current={crumb} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h1" variant="h1" id={PAGE_TITLE_ID} tabIndex={-1} sx={{ overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        {children && (
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '6px 14px',
              mt: 1,
              color: 'text.secondary',
              '& > b': { color: 'text.primary', fontWeight: 600 },
            }}
          >
            {children}
          </Box>
        )}
      </Box>
      {actions && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            width: { xs: '100%', md: 'auto' },
            '& > .MuiButton-root': { flex: { xs: 1, md: 'none' } },
          }}
        >
          {actions}
        </Box>
      )}
    </Box>
  );
}
