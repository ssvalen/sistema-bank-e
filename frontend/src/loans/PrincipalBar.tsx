import Box from '@mui/material/Box';
import type { LoanSummary } from '../api/types';
import { color } from '../theme';
import { formatProgress, paidFraction } from './progress';

/** Barra con la parte del capital que ya se pagó. */
export function PrincipalBar({ loan, height }: { loan: LoanSummary; height: number }) {
  return (
    <Box
      role="img"
      aria-label={`${formatProgress(loan)} del capital pagado`}
      sx={{ width: '100%', height, mt: 0.5, borderRadius: '4px', bgcolor: color.gray200, overflow: 'hidden' }}
    >
      <Box sx={{ width: `${paidFraction(loan) * 100}%`, height: '100%', bgcolor: 'primary.main' }} />
    </Box>
  );
}
