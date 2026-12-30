import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../api/endpoints';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Application, LoanSummary } from '../api/types';
import { AmountList } from '../shared/AmountList';
import { parseAmount, toAmountText, validateAmount } from '../shared/amount';
import { ConflictAlert } from '../shared/ConflictAlert';
import { Facts } from '../shared/Facts';
import { formatMoney, formatMonths, formatRange, formatRate } from '../shared/format';
import { applyServerErrors, maxLength, required, rules } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { AmountInput, TextInput } from '../shared/TextInput';
import { amountWithin, termWithin } from './productLimits';
import { useApplicationRefresh } from './useApplicationRefresh';

export type Decision = 'approve' | 'reject';

interface DecisionPanelProps {
  application: Application;
  decision: Decision;
  clientName?: string;
  /** Préstamos del cliente, para avisar si tiene importes vencidos. */
  loans?: LoanSummary[];
  onClose: () => void;
}

interface FormValues {
  amount: string;
  term: string;
  note: string;
}

const FIELDS = { approvedAmount: 'amount', approvedTerm: 'term', comment: 'note', reason: 'note' } as const;

/** Aprueba o rechaza con las condiciones que conserva la solicitud, y pide confirmar antes de enviar. */
export function DecisionPanel({ application, decision, clientName, loans = [], onClose }: DecisionPanelProps) {
  const approving = decision === 'approve';
  const titleId = useId();
  const queryClient = useQueryClient();
  const refresh = useApplicationRefresh();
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

  const decide = useMutation({
    mutationFn: ({ amount, term, note }: FormValues) => {
      const text = note.trim();
      const { id, version } = application;
      return approving
        ? api.approve(id, {
            approvedAmount: parseAmount(amount)!,
            approvedTerm: Number(term),
            ...(text ? { comment: text } : {}),
            version,
          })
        : api.reject(id, { reason: text, version });
    },
    onMutate: () => setMessage(null),
    onSuccess: (updated) => {
      refresh(updated);
      if (approving) void queryClient.invalidateQueries({ queryKey: queries.allClientLoans });
      notify({
        message: approving ? 'Solicitud aprobada. El préstamo quedó activo.' : 'Solicitud rechazada.',
        link: updated.loanId ? { to: `/prestamos/${updated.loanId}`, label: 'Ver préstamo' } : undefined,
      });
      onClose();
    },
    onError: (error) => {
      setMessage(applyServerErrors(error, setError, FIELDS));
      setReviewing(null);
    },
  });

  const conflict = hasCode(
    decide.error,
    'VERSION_CONFLICT',
    'APPLICATION_ALREADY_DECIDED',
    'NOT_ASSIGNEE',
    'APPLICANT_NOT_VERIFIED',
  );
  const name = approving ? 'Aprobar solicitud' : 'Rechazar solicitud';
  const subtitle = `Solicitud ${application.id}${clientName ? `, ${clientName}` : ''}`;

  return (
    <SidePanel titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !decide.isPending && onClose()}>
      {reviewing ? (
        <>
          <SidePanelHeader
            id={titleId}
            ref={confirmTitle}
            title={approving ? 'Confirmar aprobación' : 'Confirmar rechazo'}
            subtitle={subtitle}
          />
          <SidePanelBody>
            <Typography>
              {approving
                ? 'Se creará el préstamo con su cronograma y quedará activo hoy. La decisión no se puede deshacer.'
                : 'La solicitud quedará rechazada. La decisión no se puede deshacer.'}
            </Typography>
            <AmountList
              items={[
                ...(approving
                  ? [
                      { label: 'Monto aprobado', value: formatMoney(parseAmount(reviewing.amount)!) },
                      { label: 'Plazo aprobado', value: formatMonths(Number(reviewing.term)) },
                      { label: 'Tasa anual', value: formatRate(application.annualRate) },
                    ]
                  : []),
                ...(reviewing.note.trim()
                  ? [{ label: approving ? 'Comentario' : 'Motivo', value: reviewing.note.trim() }]
                  : []),
              ]}
            />
          </SidePanelBody>
          <SidePanelActions>
            <Button onClick={() => setReviewing(null)} disabled={decide.isPending}>
              Volver
            </Button>
            <Button
              variant="contained"
              color={approving ? 'primary' : 'error'}
              loading={decide.isPending}
              onClick={() => decide.mutate(reviewing)}
            >
              {name}
            </Button>
          </SidePanelActions>
        </>
      ) : (
        <Box component="form" noValidate onSubmit={handleSubmit(setReviewing)} sx={{ display: 'contents' }}>
          <SidePanelHeader id={titleId} title={name} subtitle={subtitle} />
          <SidePanelBody>
            <Typography>
              {application.verified ? 'El cliente' : 'La persona'} solicitó <b>{formatMoney(application.requestedAmount)}</b> a{' '}
              <b>{formatMonths(application.requestedTerm)}</b>.
            </Typography>
            {approving && (
              <>
                {loans
                  .filter(({ overdueAmount }) => overdueAmount > 0)
                  .map(({ id, overdueAmount }) => (
                    <Alert key={id} severity="warning">
                      El cliente tiene {formatMoney(overdueAmount)} vencidos en el préstamo {id}.
                    </Alert>
                  ))}
                <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                  <AmountInput
                    control={control}
                    name="amount"
                    label="Monto aprobado"
                    helperText={`De ${formatRange(application.minAmount, application.requestedAmount)}, sin superar lo solicitado`}
                    required
                    autoFocus
                    rules={rules(validateAmount, amountWithin(application.minAmount, application.requestedAmount))}
                  />
                  <TextInput
                    control={control}
                    name="term"
                    label="Plazo aprobado en meses"
                    helperText={`De ${application.minTerm} a ${application.maxTerm} meses`}
                    required
                    rules={rules(required, termWithin(application))}
                    slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                  />
                </Box>
                <Facts
                  items={[
                    { label: 'Tasa anual fija', value: formatRate(application.annualRate) },
                    { label: 'Fecha de desembolso', value: 'Hoy, al aprobar' },
                  ]}
                />
              </>
            )}
            <TextInput
              control={control}
              name="note"
              label={approving ? 'Comentario (opcional)' : 'Motivo del rechazo'}
              helperText={approving ? undefined : 'Queda en el historial de la solicitud. Máximo 500 caracteres'}
              required={!approving}
              autoFocus={!approving}
              multiline
              minRows={3}
              rules={
                approving
                  ? rules(maxLength(500))
                  : rules((value) => value.trim() !== '' || 'Escriba el motivo del rechazo', maxLength(500))
              }
            />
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
            <Button onClick={onClose}>Cancelar</Button>
            <Button type="submit" variant="contained" color={approving ? 'primary' : 'error'} disabled={conflict}>
              Continuar
            </Button>
          </SidePanelActions>
        </Box>
      )}
    </SidePanel>
  );
}
