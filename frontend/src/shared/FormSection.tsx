import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface FormSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Grupo de campos de un formulario de página, con su título al lado. */
export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '220px minmax(0, 720px)' },
        gap: '16px 32px',
        px: { xs: 2, lg: 2.25 },
        py: 2.75,
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <div>
        <Typography component="h2" variant="h2">
          {title}
        </Typography>
        <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>{description}</Typography>
      </div>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
          gap: '16px 20px',
          alignItems: 'start',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
