import Box from '@mui/material/Box';
import type { ReactNode } from 'react';
import { color } from '../theme';

interface AmountListProps {
  items: { label: string; value: ReactNode; total?: boolean }[];
}

/** Datos en renglones, con el valor alineado a la derecha. */
export function AmountList({ items }: AmountListProps) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        '& > div': {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 2,
          py: '7px',
          borderBottom: `1px solid ${color.gray100}`,
          '&:last-of-type': { borderBottom: 0 },
        },
        '& dt': { color: 'text.secondary' },
        '& dd': { m: 0, fontWeight: 600, textAlign: 'right', overflowWrap: 'anywhere' },
      }}
    >
      {items.map(({ label, value, total }) => (
        <Box
          key={label}
          sx={total ? { fontSize: '1rem', '& dt': { color: 'text.primary' }, '& dd': { fontWeight: 700 } } : undefined}
        >
          <dt>{label}</dt>
          <dd>{value}</dd>
        </Box>
      ))}
    </Box>
  );
}
