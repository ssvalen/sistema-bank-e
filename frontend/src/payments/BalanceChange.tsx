import Box from '@mui/material/Box';
import { formatMoney } from '../shared/format';
import { color } from '../theme';

interface BalanceChangeProps {
  before?: number;
  after: number;
  beforeLabel?: string;
  afterLabel?: string;
}

/** Dos importes en contraste. El anterior se omite si la operación pudo haberse aplicado ya. */
export function BalanceChange({
  before,
  after,
  beforeLabel = 'Saldo pendiente',
  afterLabel = 'Saldo después del pago',
}: BalanceChangeProps) {
  return (
    <Box
      component="dl"
      sx={{
        display: 'grid',
        gridTemplateColumns: before === undefined ? '1fr' : '1fr 1fr',
        m: 0,
        border: `1px solid ${color.gray300}`,
        borderRadius: '6px',
        overflow: 'hidden',
        '& > div': { px: 1.75, py: 1.25 },
        '& > div:last-of-type': { bgcolor: color.sky100 },
        '& dt': { color: 'text.secondary', fontSize: '0.8125rem' },
        '& dd': { m: 0, fontSize: '1.125rem', fontWeight: 650 },
      }}
    >
      {before !== undefined && (
        <div>
          <dt>{beforeLabel}</dt>
          <dd>{formatMoney(before)}</dd>
        </div>
      )}
      <div>
        <dt>{afterLabel}</dt>
        <dd>{formatMoney(after)}</dd>
      </div>
    </Box>
  );
}
