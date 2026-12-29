import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { api } from '../api/endpoints';
import { queries } from '../api/queries';
import type { ApplicationInput, Product } from '../api/types';
import { parseAmount, validateAmount } from '../shared/amount';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatMoney, formatRate } from '../shared/format';
import { applyServerErrors, maxLength, required, rules } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { AmountInput, TextInput } from '../shared/TextInput';
import { amountWithin, termWithin } from './productLimits';

interface ApplicationFormDialogProps {
  clientId: number;
  onClose: () => void;
  onCreated: () => void;
}

export function ApplicationFormDialog({ clientId, onClose, onCreated }: ApplicationFormDialogProps) {
  const titleId = useId();
  const { data: products, error, refetch } = useQuery(queries.products());

  return (
    <Dialog open maxWidth="sm" fullWidth aria-labelledby={titleId} onClose={(_, reason) => reason === 'escapeKeyDown' && onClose()}>
      <DialogTitle id={titleId}>Nueva solicitud de préstamo</DialogTitle>
      {products && products.length > 0 ? (
        <ApplicationForm clientId={clientId} products={products} onClose={onClose} onCreated={onCreated} />
      ) : (
        <>
          <DialogContent>
            {error ? (
              <LoadError error={error} onRetry={() => void refetch()} />
            ) : products ? (
              <Empty title="No hay productos de préstamo disponibles" />
            ) : (
              <Loading label="Cargando condiciones del préstamo" />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose}>Cerrar</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}

interface FormValues {
  productId: string;
  requestedAmount: string;
  requestedTerm: string;
  purpose: string;
  monthlyIncome: string;
  occupation: string;
  notes: string;
}

const FIELDS = {
  productId: 'productId',
  requestedAmount: 'requestedAmount',
  requestedTerm: 'requestedTerm',
  purpose: 'purpose',
  monthlyIncome: 'monthlyIncome',
  occupation: 'occupation',
  notes: 'notes',
} as const;

function toInput(values: FormValues): ApplicationInput {
  const notes = values.notes.trim();
  return {
    productId: Number(values.productId),
    requestedAmount: parseAmount(values.requestedAmount)!,
    requestedTerm: Number(values.requestedTerm),
    purpose: values.purpose.trim(),
    monthlyIncome: parseAmount(values.monthlyIncome)!,
    occupation: values.occupation.trim(),
    ...(notes ? { notes } : {}),
  };
}

function ApplicationForm({
  clientId,
  products,
  onClose,
  onCreated,
}: ApplicationFormDialogProps & { products: Product[] }) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const [message, setMessage] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<FormValues>({
    mode: 'onTouched',
    defaultValues: {
      productId: String(products[0].id),
      requestedAmount: '',
      requestedTerm: '',
      purpose: '',
      monthlyIncome: '',
      occupation: '',
      notes: '',
    },
  });
  const productId = useWatch({ control, name: 'productId' });
  const product = products.find(({ id }) => String(id) === productId) ?? products[0];

  const create = useMutation({
    mutationFn: (input: ApplicationInput) => api.createApplication(clientId, input),
    onMutate: () => setMessage(null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queries.clientApplications(clientId) });
      notify({ message: 'Solicitud registrada.' });
      onCreated();
    },
    onError: (error) => setMessage(applyServerErrors(error, setError, FIELDS)),
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((values) => create.mutate(toInput(values)))}
      sx={{ display: 'contents' }}
    >
      <DialogContent>
        <Stack spacing={2.5}>
          <Alert severity="info" icon={false}>
            {product.name}: tasa fija anual de {formatRate(product.annualRate)}, de {formatMoney(product.minAmount)} a{' '}
            {formatMoney(product.maxAmount)}, de {product.minTerm} a {product.maxTerm} meses.
          </Alert>
          {products.length > 1 && (
            <TextInput control={control} name="productId" label="Producto" select required>
              {products.map(({ id, name }) => (
                <MenuItem key={id} value={String(id)}>
                  {name}
                </MenuItem>
              ))}
            </TextInput>
          )}
          <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            <AmountInput
              control={control}
              name="requestedAmount"
              label="Monto solicitado"
              required
              autoFocus
              rules={rules(validateAmount, amountWithin(product.minAmount, product.maxAmount))}
            />
            <TextInput
              control={control}
              name="requestedTerm"
              label="Plazo en meses"
              required
              rules={rules(required, termWithin(product))}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
            <AmountInput
              control={control}
              name="monthlyIncome"
              label="Ingreso mensual"
              required
              rules={rules(validateAmount)}
            />
            <TextInput
              control={control}
              name="occupation"
              label="Ocupación"
              required
              rules={rules(required, maxLength(100))}
            />
          </Box>
          <TextInput
            control={control}
            name="purpose"
            label="Destino del crédito"
            required
            rules={rules(required, maxLength(250))}
          />
          <TextInput
            control={control}
            name="notes"
            label="Observaciones (opcional)"
            multiline
            minRows={2}
            rules={rules(maxLength(500))}
          />
          {message && <Alert severity="error">{message}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={create.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" loading={create.isPending}>
          Registrar solicitud
        </Button>
      </DialogActions>
    </Box>
  );
}
