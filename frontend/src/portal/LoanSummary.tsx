import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import type { Product } from '../api/types';
import { AmountList } from '../shared/AmountList';
import { parseAmount } from '../shared/amount';
import { formatMoney, formatMonths, formatRate } from '../shared/format';
import { useRequest } from './request';
import { findProduct } from './requestForm';

/** Recuerda el préstamo elegido mientras se llenan los demás pasos. */
export function LoanSummary({ products }: { products: Product[] }) {
  const { form, advance } = useRequest();
  const { productId, requestedAmount, requestedTerm } = form.getValues();
  const product = findProduct(products, productId);
  const amount = parseAmount(requestedAmount);
  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 0.5 }}>
        <Typography component="h2" variant="h2">
          Su solicitud
        </Typography>
        <Link component="button" type="button" aria-label="Cambiar el préstamo" onClick={() => advance(0)}>
          Cambiar
        </Link>
      </Box>
      <AmountList
        items={[
          { label: 'Préstamo', value: product?.name ?? 'Sin elegir' },
          ...(product ? [{ label: 'Tasa anual', value: formatRate(product.annualRate) }] : []),
          ...(amount === null ? [] : [{ label: 'Monto', value: formatMoney(amount) }]),
          { label: 'Plazo', value: formatMonths(Number(requestedTerm)) },
        ]}
      />
    </>
  );
}
