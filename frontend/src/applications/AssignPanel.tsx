import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '../api/endpoints';
import { hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { Application } from '../api/types';
import { AmountList } from '../shared/AmountList';
import { ConflictAlert } from '../shared/ConflictAlert';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatInstantDay, formatMoney, formatMonths } from '../shared/format';
import { applyServerErrors, maxLength, rules } from '../shared/forms';
import { useNotify } from '../shared/notifications';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { TextInput } from '../shared/TextInput';
import { useApplicationRefresh } from './useApplicationRefresh';

interface AssignPanelProps {
  application: Application;
  clientName?: string;
  onClose: () => void;
  onAssigned?: () => void;
}

interface FormValues {
  assigneeId: string;
  reason: string;
}

const FIELDS = { assigneeId: 'assigneeId', reason: 'reason' } as const;

/** Asigna una solicitud sin responsable o la pasa a otra persona. Exige motivo. */
export function AssignPanel({ application, clientName, onClose, onAssigned }: AssignPanelProps) {
  const titleId = useId();
  const refresh = useApplicationRefresh();
  const notify = useNotify();
  const { id, version, assignedTo, assignedAt, requestedAmount, requestedTerm } = application;
  const words = assignedTo
    ? { action: 'Reasignar', noun: 'reasignación', done: 'reasignada', person: 'Nueva persona responsable' }
    : { action: 'Asignar', noun: 'asignación', done: 'asignada', person: 'Persona responsable' };
  const { data: staff, error, refetch } = useQuery(queries.staff());
  const [message, setMessage] = useState<string | null>(null);
  const { control, handleSubmit, setError } = useForm<FormValues>({ defaultValues: { assigneeId: '', reason: '' } });

  const assign = useMutation({
    mutationFn: ({ assigneeId, reason }: FormValues) =>
      api.reassign(id, { assigneeId: Number(assigneeId), reason: reason.trim(), version }),
    onMutate: () => setMessage(null),
    onSuccess: (updated) => {
      refresh(updated);
      notify({ message: `Solicitud ${id} ${words.done} a ${updated.assignedTo}.` });
      onAssigned?.();
      onClose();
    },
    onError: (failure) => setMessage(applyServerErrors(failure, setError, FIELDS)),
  });
  const conflict = hasCode(assign.error, 'VERSION_CONFLICT', 'APPLICATION_ALREADY_DECIDED');

  return (
    <SidePanel titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !assign.isPending && onClose()}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => assign.mutate(values))}
        sx={{ display: 'contents' }}
      >
        <SidePanelHeader id={titleId} title={`${words.action} solicitud ${id}`} />
        <SidePanelBody>
          <AmountList
            items={[
              ...(clientName ? [{ label: application.verified ? 'Cliente' : 'Solicitante', value: clientName }] : []),
              { label: 'Monto y plazo', value: `${formatMoney(requestedAmount)} a ${formatMonths(requestedTerm)}` },
              {
                label: 'Responsable actual',
                value: assignedTo
                  ? `${assignedTo}${assignedAt ? `, desde el ${formatInstantDay(assignedAt)}` : ''}`
                  : 'Sin asignar',
              },
            ]}
          />
          {error ? (
            <LoadError error={error} onRetry={() => void refetch()} />
          ) : !staff ? (
            <Loading label="Cargando personas" rows={2} />
          ) : staff.length === 0 ? (
            <Empty title="No hay personas que puedan recibir solicitudes">
              Aparecen aquí cuando ingresan por primera vez con un rol que decide.
            </Empty>
          ) : (
            <>
              <TextInput
                control={control}
                name="assigneeId"
                label={words.person}
                select
                required
                autoFocus
                rules={rules((value) => value !== '' || 'Elija a la persona responsable')}
              >
                {staff.map((person) => (
                  <MenuItem key={person.id} value={String(person.id)}>
                    {person.displayName}
                  </MenuItem>
                ))}
              </TextInput>
              <TextInput
                control={control}
                name="reason"
                label={`Motivo de la ${words.noun}`}
                helperText="Obligatorio. Queda en el historial de asignaciones"
                required
                multiline
                minRows={3}
                rules={rules(
                  (value) => value.trim() !== '' || `Escriba el motivo de la ${words.noun}`,
                  maxLength(500),
                )}
              />
              <Typography sx={{ color: 'text.secondary' }}>
                Desde ese momento solo {assignedTo ? 'la nueva persona' : 'esa persona'} podrá aprobarla o rechazarla.
              </Typography>
            </>
          )}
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
          <Button onClick={onClose} disabled={assign.isPending}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={assign.isPending} disabled={!staff?.length || conflict}>
            {words.action} solicitud
          </Button>
        </SidePanelActions>
      </Box>
    </SidePanel>
  );
}
