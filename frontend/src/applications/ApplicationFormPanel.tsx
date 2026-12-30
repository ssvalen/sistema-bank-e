import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { api } from '../api/endpoints';
import { errorMessage, hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { ApplicationInput, Client, Product } from '../api/types';
import { parseAmount, validateAmount } from '../shared/amount';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatRange } from '../shared/format';
import { applyServerErrors, maxLength, required, rules } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { AmountInput, TextInput } from '../shared/TextInput';
import { ProductChoice } from './ProductChoice';
import { amountWithin, termWithin } from './productLimits';
import { useApplicationRefresh } from './useApplicationRefresh';

interface ApplicationFormPanelProps {
  client: Client;
  onClose: () => void;
  onCreated: () => void;
  /** Muestra las solicitudes que impiden registrar otra. */
  onShowOpen: () => void;
}

/** Registra una solicitud para un cliente con uno de los modelos activos. */
export function ApplicationFormPanel(props: ApplicationFormPanelProps) {
  const { client, onClose } = props;
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const { data: products, error, refetch } = useQuery(queries.products());

  return (
    <SidePanel titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !pending && onClose()}>
      <SidePanelHeader
        id={titleId}
        title="Nueva solicitud de préstamo"
        subtitle={`${client.firstName} ${client.lastName}. La tasa y los límites quedan fijos al registrar.`}
      />
      {products && products.length > 0 ? (
        <ApplicationForm {...props} products={products} onPending={setPending} />
      ) : (
        <>
          <SidePanelBody>
            {error ? (
              <LoadError error={error} onRetry={() => void refetch()} />
            ) : products ? (
              <Empty title="No hay modelos de préstamo activos">
                Pida a la persona supervisora que active o cree un modelo para poder registrar solicitudes.
              </Empty>
            ) : (
              <Loading label="Cargando modelos de préstamo" />
            )}
          </SidePanelBody>
          <SidePanelActions>
            <Button onClick={onClose}>Cerrar</Button>
          </SidePanelActions>
        </>
      )}
    </SidePanel>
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

interface ApplicationFormProps extends ApplicationFormPanelProps {
  products: Product[];
  onPending: (pending: boolean) => void;
}

function ApplicationForm({ client, products, onClose, onCreated, onShowOpen, onPending }: ApplicationFormProps) {
  const queryClient = useQueryClient();
  const refresh = useApplicationRefresh();
  const notify = useNotify();
  const [message, setMessage] = useState<string | null>(null);
  const { control, handleSubmit, setError, setValue, clearErrors } = useForm<FormValues>({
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
  // Un modelo desactivado deja de llegar en la lista y hay que elegir otro.
  const product = products.find(({ id }) => String(id) === productId);

  const create = useMutation({
    mutationFn: (input: ApplicationInput) => api.createApplication(client.id, input),
    onMutate: () => {
      setMessage(null);
      onPending(true);
    },
    onSettled: () => onPending(false),
    onSuccess: (created) => {
      refresh(created);
      notify({ message: 'Solicitud registrada.' });
      onCreated();
    },
    onError: (error) => {
      if (hasCode(error, 'PRODUCT_INACTIVE')) {
        void queryClient.invalidateQueries({ queryKey: queries.products().queryKey });
        setValue('productId', '');
        setError('productId', { type: 'server', message: errorMessage(error) }, { shouldFocus: true });
        return;
      }
      setMessage(applyServerErrors(error, setError, FIELDS));
    },
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit((values) => create.mutate(toInput(values)))}
      sx={{ display: 'contents' }}
    >
      <SidePanelBody>
        <ProductChoice
          control={control}
          name="productId"
          products={products}
          rules={rules(
            (value) => products.some(({ id }) => String(id) === value) || 'Elija un modelo de préstamo',
          )}
          // Los errores anteriores se referían a los límites del otro modelo.
          onChosen={() => clearErrors(['requestedAmount', 'requestedTerm'])}
        />
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <AmountInput
            control={control}
            name="requestedAmount"
            label="Monto solicitado"
            helperText={product && `De ${formatRange(product.minAmount, product.maxAmount)}`}
            required
            autoFocus
            rules={rules(validateAmount, ...(product ? [amountWithin(product.minAmount, product.maxAmount)] : []))}
          />
          <TextInput
            control={control}
            name="requestedTerm"
            label="Plazo en meses"
            helperText={product && `De ${product.minTerm} a ${product.maxTerm} meses`}
            required
            rules={rules(required, ...(product ? [termWithin(product)] : []))}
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
        {message && (
          <Alert severity="error">
            <AlertTitle>No se registró la solicitud</AlertTitle>
            {message}
            {hasCode(create.error, 'TOO_MANY_OPEN_APPLICATIONS') && (
              <Box sx={{ mt: 1 }}>
                <Button variant="outlined" size="small" onClick={onShowOpen}>
                  Descartar y ver las que están en proceso
                </Button>
              </Box>
            )}
          </Alert>
        )}
      </SidePanelBody>
      <SidePanelActions>
        <Button onClick={onClose} disabled={create.isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" loading={create.isPending}>
          Registrar solicitud
        </Button>
      </SidePanelActions>
    </Box>
  );
}
