import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../api/endpoints';
import { errorMessage, hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { CatalogProduct, ProductInput } from '../api/types';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { ConflictAlert } from '../shared/ConflictAlert';
import { formatRange } from '../shared/format';
import { applyServerErrors, integerBetween, maxLength, required, rules } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { AmountInput, TextInput } from '../shared/TextInput';
import { parsePercent, toPercentText, validatePercent } from './rate';

interface ProductPanelProps {
  /** Modelo por editar. Sin él se crea uno nuevo. */
  product?: CatalogProduct;
  onClose: () => void;
}

type FormValues = Record<keyof ProductInput, string>;

const FIELDS = {
  name: 'name',
  annualRate: 'annualRate',
  minAmount: 'minAmount',
  maxAmount: 'maxAmount',
  minTerm: 'minTerm',
  maxTerm: 'maxTerm',
} as const;

const LOWEST_AMOUNT = 1;
const HIGHEST_AMOUNT = 10_000_000;
const LONGEST_TERM = 360;

function withinAmounts(text: string): string | true {
  const value = parseAmount(text);
  return (
    (value !== null && value >= LOWEST_AMOUNT && value <= HIGHEST_AMOUNT) ||
    `Escriba un importe de ${formatRange(LOWEST_AMOUNT, HIGHEST_AMOUNT)}`
  );
}

const toForm = (product?: CatalogProduct): FormValues => ({
  name: product?.name ?? '',
  annualRate: product ? toPercentText(product.annualRate) : '',
  minAmount: product ? toAmountText(product.minAmount) : '',
  maxAmount: product ? toAmountText(product.maxAmount) : '',
  minTerm: product ? String(product.minTerm) : '',
  maxTerm: product ? String(product.maxTerm) : '',
});

const toInput = (values: FormValues): ProductInput => ({
  name: values.name.trim(),
  annualRate: parsePercent(values.annualRate)!,
  minAmount: parseAmount(values.minAmount)!,
  maxAmount: parseAmount(values.maxAmount)!,
  minTerm: Number(values.minTerm),
  maxTerm: Number(values.maxTerm),
});

/** Crea o edita un modelo de préstamo. */
export function ProductPanel({ product, onClose }: ProductPanelProps) {
  const titleId = useId();
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [message, setMessage] = useState<string | null>(null);
  const { control, handleSubmit, setError, getValues } = useForm<FormValues>({
    mode: 'onTouched',
    defaultValues: toForm(product),
  });

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: queries.catalog().queryKey });
    void queryClient.invalidateQueries({ queryKey: queries.products().queryKey });
  }

  const save = useMutation({
    mutationFn: (input: ProductInput) =>
      product
        ? api.updateProduct(product.id, { ...input, active: product.active, version: product.version })
        : api.createProduct(input),
    onMutate: () => setMessage(null),
    onSuccess: () => {
      refresh();
      notify({ message: product ? 'Cambios guardados.' : 'Modelo creado. Ya se puede usar en solicitudes nuevas.' });
      onClose();
    },
    onError: (error) => {
      if (hasCode(error, 'DUPLICATE_PRODUCT_NAME')) {
        setError('name', { type: 'server', message: errorMessage(error) }, { shouldFocus: true });
        return;
      }
      setMessage(applyServerErrors(error, setError, FIELDS));
    },
  });
  const conflict = hasCode(save.error, 'VERSION_CONFLICT');

  return (
    <SidePanel titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !save.isPending && onClose()}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => save.mutate(toInput(values)))}
        sx={{ display: 'contents' }}
      >
        <SidePanelHeader
          id={titleId}
          title={product ? 'Editar modelo' : 'Nuevo modelo de préstamo'}
          subtitle={product?.name}
        />
        <SidePanelBody>
          {product && (
            <Alert severity="info">
              Las solicitudes ya registradas conservan la tasa y los límites con los que se crearon.
            </Alert>
          )}
          <TextInput
            control={control}
            name="name"
            label="Nombre"
            required
            autoFocus
            rules={rules(required, maxLength(100))}
          />
          <TextInput
            control={control}
            name="annualRate"
            label="Tasa anual en porcentaje"
            helperText="Por ejemplo, 12.5"
            required
            autoComplete="off"
            rules={rules(validatePercent)}
            slotProps={{
              input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
              htmlInput: { inputMode: 'decimal' },
            }}
          />
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <AmountInput
              control={control}
              name="minAmount"
              label="Monto mínimo"
              required
              rules={rules(validateAmount, withinAmounts)}
            />
            <AmountInput
              control={control}
              name="maxAmount"
              label="Monto máximo"
              required
              rules={rules(
                validateAmount,
                withinAmounts,
                (value) =>
                  parseAmount(value)! >= (parseAmount(getValues('minAmount')) ?? 0) ||
                  'Debe ser mayor o igual que el monto mínimo',
              )}
            />
            <TextInput
              control={control}
              name="minTerm"
              label="Plazo mínimo en meses"
              required
              rules={rules(required, integerBetween(1, LONGEST_TERM))}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
            <TextInput
              control={control}
              name="maxTerm"
              label="Plazo máximo en meses"
              required
              rules={rules(
                required,
                integerBetween(1, LONGEST_TERM),
                (value) =>
                  !(Number(value) < Number(getValues('minTerm'))) || 'Debe ser mayor o igual que el plazo mínimo',
              )}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
          </Box>
          {message &&
            (conflict ? (
              <ConflictAlert
                message={message}
                onReload={() => {
                  refresh();
                  onClose();
                }}
              />
            ) : (
              <Alert severity="error">{message}</Alert>
            ))}
        </SidePanelBody>
        <SidePanelActions>
          <Button onClick={onClose} disabled={save.isPending}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={save.isPending} disabled={conflict}>
            {product ? 'Guardar cambios' : 'Crear modelo'}
          </Button>
        </SidePanelActions>
      </Box>
    </SidePanel>
  );
}
