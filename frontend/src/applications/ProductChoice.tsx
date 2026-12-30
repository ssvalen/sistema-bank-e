import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import { useId } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import type { Product } from '../api/types';
import { FieldMessage } from '../shared/FieldMessage';
import { formatRange, formatRate } from '../shared/format';
import type { rules as buildRules } from '../shared/forms';
import { color } from '../theme';

interface ProductChoiceProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  products: Product[];
  rules: ReturnType<typeof buildRules>;
  onChosen: () => void;
  label?: string;
}

/** Elige el modelo viendo su tasa y sus límites. */
export function ProductChoice<T extends FieldValues>({
  control,
  name,
  products,
  rules,
  onChosen,
  label = 'Modelo de préstamo',
}: ProductChoiceProps<T>) {
  const labelId = useId();
  const errorId = useId();
  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { error },
  } = useController({ control, name, rules });

  return (
    <FormControl error={Boolean(error)}>
      <FormLabel id={labelId} sx={{ mb: 0.75, fontSize: '0.875rem', fontWeight: 600 }}>
        {label}
      </FormLabel>
      <RadioGroup
        aria-labelledby={labelId}
        aria-describedby={error && errorId}
        name={name}
        value={value}
        onBlur={onBlur}
        onChange={(event) => {
          onChange(event);
          onChosen();
        }}
        sx={{ gap: 1 }}
      >
        {products.map((product, index) => (
          <Box
            key={product.id}
            component="label"
            sx={{
              display: 'grid',
              gridTemplateColumns: 'auto minmax(0, 1fr) auto',
              alignItems: 'center',
              columnGap: 1,
              px: 1,
              py: 1,
              border: `1px solid ${color.gray400}`,
              borderRadius: '6px',
              cursor: 'pointer',
              '&:hover': { bgcolor: color.indigo50 },
              '&:has(:checked)': { borderColor: color.indigo600, bgcolor: color.indigo50 },
            }}
          >
            <Radio
              size="small"
              value={String(product.id)}
              slotProps={{ input: { ref: index === 0 ? ref : undefined } }}
              sx={{ gridRow: 'span 2' }}
            />
            <Box component="span" sx={{ fontWeight: 650, overflowWrap: 'anywhere' }}>
              {product.name}
            </Box>
            <Box component="span" sx={{ pr: 1, fontWeight: 600 }}>
              {formatRate(product.annualRate)}
              <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>
                {' '}
                anual
              </Box>
            </Box>
            <Box component="span" sx={{ gridColumn: '2 / -1', color: 'text.secondary', fontSize: '0.8125rem' }}>
              De {formatRange(product.minAmount, product.maxAmount)}, de {product.minTerm} a {product.maxTerm} meses
            </Box>
          </Box>
        ))}
      </RadioGroup>
      {error?.message && (
        <FormHelperText id={errorId}>
          <FieldMessage>{error.message}</FieldMessage>
        </FormHelperText>
      )}
    </FormControl>
  );
}
