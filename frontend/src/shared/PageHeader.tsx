import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, type ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  documentTitle?: string;
  children?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, documentTitle = title, children, actions }: PageHeaderProps) {
  useEffect(() => {
    document.title = `${documentTitle} - Gestión de préstamos`;
  }, [documentTitle]);

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'flex-start' } }}
    >
      <Stack spacing={0.75} sx={{ minWidth: 0 }}>
        <Typography component="h1" variant="h1" sx={{ overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        {children}
      </Stack>
      {actions && (
        <Stack direction="row" spacing={1.5} sx={{ flexShrink: 0 }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );
}
