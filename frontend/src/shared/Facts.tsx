import Box from '@mui/material/Box';
import type { ReactNode } from 'react';

interface FactsProps {
  /** `wide` da más ancho a un valor largo. Ocupa toda la fila o, con `double`, dos columnas. */
  items: { label: string; value: ReactNode; wide?: boolean | 'double' }[];
}

/** Datos con su etiqueta, repartidos en columnas. */
export function Facts({ items }: FactsProps) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gap: { xs: '12px 16px', md: '14px 24px' },
        gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(auto-fill, minmax(160px, 1fr))' },
      }}
    >
      {items.map(({ label, value, wide }) => (
        <Box key={label} sx={{ gridColumn: wide === 'double' ? 'span 2' : wide ? '1 / -1' : undefined }}>
          <Box component="dt" sx={{ color: 'text.secondary', fontSize: '0.8125rem' }}>
            {label}
          </Box>
          <Box component="dd" sx={{ m: 0, fontWeight: 600, overflowWrap: 'anywhere' }}>
            {value}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
