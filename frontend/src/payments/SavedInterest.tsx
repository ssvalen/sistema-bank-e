import MoneyOffOutlined from '@mui/icons-material/MoneyOffOutlined';
import Box from '@mui/material/Box';
import { formatMoney } from '../shared/format';
import { color } from '../theme';

/** Interés que el cliente deja de pagar. */
export function SavedInterest({ label, amount }: { label: string; amount: number }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 1.75,
        py: 1.25,
        border: `1px solid ${color.teal600}`,
        borderRadius: '6px',
        bgcolor: color.teal50,
        color: color.teal600,
        '& dl': { m: 0 },
        '& dt': { fontSize: '0.8125rem' },
        '& dd': { m: 0, fontSize: '1.125rem', fontWeight: 650 },
      }}
    >
      <MoneyOffOutlined aria-hidden="true" sx={{ fontSize: 20 }} />
      <dl>
        <dt>{label}</dt>
        <dd>{formatMoney(amount)}</dd>
      </dl>
    </Box>
  );
}
