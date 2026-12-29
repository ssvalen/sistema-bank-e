import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../api/endpoints';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Application, Product } from '../api/types';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { Facts } from '../shared/Facts';
import { LoadError, Loading } from '../shared/Feedback';
import { formatMoney, formatMonths, formatRate } from '../shared/format';
import { applyServerErrors, maxLength, required, rules } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { AmountInput, TextInput } from '../shared/TextInput';
import { amountWithin, termWithin } from './productLimits';

export type Decision = 'approve' | 'reject';

interface DecisionDialogProps {
  application: Application;
  decision: Decision;
  onClose: () => void;
}

export function DecisionDialog({ application, decision, onClose }: DecisionDialogProps) {
  const titleId = useId();
  const approving = decision === 'approve';
  const { data: products, error, refetch } = useQuery({ ...queries.products(), enabled: approving });
  const product = products?.find(({ id }) => id === application.productId);

  return (
    <Dialog open maxWidth="sm" fullWidth aria-labelledby={titleId} onClose={(_, reason) => reason === 'escapeKeyDown' && onClose()}>
      {approving && !product ? (
        <>
          <DialogTitle id={titleId}>Aprobar solicitud</DialogTitle>
          <DialogContent>
            {error || products ? (
              <LoadError error={error} onRetry={() => void refetch()} />
            ) : (
              <Loading label="Cargando condiciones del préstamo" />
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose}>Cerrar</Button>
          </DialogActions>
        </>
      ) : (
        <DecisionForm
          application={application}
          product={approving ? product : undefined}
          titleId={titleId}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

interface FormValues {
  amount: string;
  term: string;
  note: string;
}

const FIELDS = { approvedAmount: 'amount', approvedTerm: 'term', comment: 'note', reason: 'note' } as const;

interface DecisionFormProps {
  application: Application;
  /** Presente al aprobar, ausente al rechazar. */
  product: Product | undefined;
  titleId: string;
  onClose: () => void;
}

function DecisionForm({ application, product, titleId, onClose }: DecisionFormProps) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const confirmTitle = useRef<HTMLHeadingElement>(null);
  const [reviewing, setReviewing] = useState<FormValues | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<FormValues>({
    mode: 'onTouched',
    defaultValues: {
      amount: toAmountText(application.requestedAmount),
      term: String(application.requestedTerm),
      note: '',
    },
  });

  useEffect(() => {
    if (reviewing) confirmTitle.current?.focus();
  }, [reviewing]);

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: queries.clientApplications(application.clientId) });
    void queryClient.invalidateQueries({ queryKey: queries.clientLoans(application.clientId).queryKey });
  }

  const decide = useMutation({
    mutationFn: ({ amount, term, note }: FormValues) => {
      const text = note.trim();
      const { id, version } = application;
      return product
        ? api.approve(id, {
            approvedAmount: parseAmount(amount)!,
            approvedTerm: Number(term),
            ...(text ? { comment: text } : {}),
            version,
          })
        : api.reject(id, { reason: text, version });
    },
    onMutate: () => setMessage(null),
    onSuccess: ({ loanId }) => {
      refresh();
      notify({
        message: product ? 'Solicitud aprobada. El préstamo quedó activo.' : 'Solicitud rechazada.',
        link: loanId ? { to: `/prestamos/${loanId}`, label: 'Ver préstamo' } : undefined,
      });
      onClose();
    },
    onError: (error) => {
      setMessage(applyServerErrors(error, setError, FIELDS));
      setReviewing(null);
    },
  });

  const conflict = hasCode(decide.error, 'VERSION_CONFLICT', 'APPLICATION_ALREADY_DECIDED');
  const name = product ? 'Aprobar solicitud' : 'Rechazar solicitud';

  if (reviewing) {
    return (
      <>
        <DialogTitle id={titleId} ref={confirmTitle} tabIndex={-1} sx={{ outline: 'none' }}>
          {product ? 'Confirmar aprobación' : 'Confirmar rechazo'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography>
              {product
                ? 'Se creará el préstamo con su cronograma y quedará activo hoy. La decisión no se puede deshacer.'
                : 'La solicitud quedará rechazada. La decisión no se puede deshacer.'}
            </Typography>
            <Facts
              items={[
                ...(product
                  ? [
                      { label: 'Monto aprobado', value: formatMoney(parseAmount(reviewing.amount)!) },
                      { label: 'Plazo aprobado', value: formatMonths(Number(reviewing.term)) },
                      { label: 'Tasa anual', value: formatRate(product.annualRate) },
                    ]
                  : []),
                ...(reviewing.note.trim()
                  ? [{ label: product ? 'Comentario' : 'Motivo', value: reviewing.note.trim(), wide: true }]
                  : []),
              ]}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReviewing(null)} disabled={decide.isPending}>
            Volver
          </Button>
          <Button
            variant="contained"
            color={product ? 'primary' : 'error'}
            loading={decide.isPending}
            onClick={() => decide.mutate(reviewing)}
          >
            {name}
          </Button>
        </DialogActions>
      </>
    );
  }

  return (
    <Box component="form" noValidate onSubmit={handleSubmit(setReviewing)} sx={{ display: 'contents' }}>
      <DialogTitle id={titleId}>{name}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          <Typography>
            El cliente solicitó {formatMoney(application.requestedAmount)} a {formatMonths(application.requestedTerm)}.
          </Typography>
          {product && (
            <>
              <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <AmountInput
                  control={control}
                  name="amount"
                  label="Monto aprobado"
                  required
                  autoFocus
                  rules={rules(validateAmount, amountWithin(product.minAmount, application.requestedAmount))}
                />
                <TextInput
                  control={control}
                  name="term"
                  label="Plazo aprobado en meses"
                  required
                  rules={rules(required, termWithin(product))}
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
              </Box>
              <Facts
                items={[
                  { label: 'Tasa anual fija', value: formatRate(product.annualRate) },
                  { label: 'Fecha de desembolso', value: 'Hoy, al aprobar' },
                ]}
              />
            </>
          )}
          <TextInput
            control={control}
            name="note"
            label={product ? 'Comentario (opcional)' : 'Motivo del rechazo'}
            required={!product}
            autoFocus={!product}
            multiline
            minRows={3}
            rules={product ? rules(maxLength(500)) : rules(required, maxLength(500))}
          />
          {message && (
            <Alert
              severity={conflict ? 'warning' : 'error'}
              action={
                conflict && (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => {
                      refresh();
                      onClose();
                    }}
                  >
                    Descartar y recargar
                  </Button>
                )
              }
            >
              {message}
              {conflict && ' Al recargar las solicitudes se descarta lo que escribió aquí.'}
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="contained" color={product ? 'primary' : 'error'} disabled={conflict}>
          Continuar
        </Button>
      </DialogActions>
    </Box>
  );
}
