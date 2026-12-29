import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { hasCode } from '../api/errors';
import type { Client, ClientInput } from '../api/types';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { DateInput } from '../shared/DateInput';
import { applyServerErrors } from '../shared/forms';
import { DOCUMENT_LABEL } from '../shared/labels';
import { TextInput } from '../shared/TextInput';
import {
  addressRules,
  birthDateRules,
  documentRules,
  emailRules,
  latestBirthDate,
  nameRules,
  nitRules,
  phoneRules,
  toClientInput,
  type ClientFormValues,
} from './clientFields';

const FIELDS = {
  documentType: 'documentType',
  documentNumber: 'documentNumber',
  firstName: 'firstName',
  lastName: 'lastName',
  birthDate: 'birthDate',
  address: 'address',
  email: 'email',
  phone: 'phone',
  nit: 'nit',
} as const;

interface ClientFormProps {
  defaultValues: ClientFormValues;
  submitLabel: string;
  cancelTo: string;
  save: (input: ClientInput) => Promise<Client>;
  onSaved: (client: Client) => void;
  onReload?: () => void;
}

export function ClientForm({ defaultValues, submitLabel, cancelTo, save, onSaved, onReload }: ClientFormProps) {
  const { control, handleSubmit, setError, getValues, trigger, formState } = useForm<ClientFormValues>({
    defaultValues,
    mode: 'onTouched',
  });
  const documentType = useWatch({ control, name: 'documentType' });
  const reviewDocument = useEffectEvent(() => {
    if (formState.touchedFields.documentNumber || formState.isSubmitted) void trigger('documentNumber');
  });
  useEffect(() => reviewDocument(), [documentType]);

  const [message, setMessage] = useState<string | null>(null);
  const [confirmReload, setConfirmReload] = useState(false);

  const mutation = useMutation({
    mutationFn: save,
    onMutate: () => setMessage(null),
    onSuccess: onSaved,
    onError: (error) => {
      if (hasCode(error, 'DUPLICATE_DOCUMENT')) {
        setError(
          'documentNumber',
          { type: 'server', message: 'Ya existe un cliente con ese documento' },
          { shouldFocus: true },
        );
        return;
      }
      setMessage(applyServerErrors(error, setError, FIELDS));
    },
  });
  const conflict = hasCode(mutation.error, 'VERSION_CONFLICT');

  return (
    <Paper
      component="form"
      variant="outlined"
      noValidate
      onSubmit={handleSubmit((values) => mutation.mutate(toClientInput(values)))}
      sx={{ p: { xs: 2, sm: 3 }, maxWidth: 820 }}
    >
      <Stack spacing={3}>
        <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <TextInput control={control} name="firstName" label="Nombre" required rules={nameRules} autoFocus />
          <TextInput control={control} name="lastName" label="Apellido" required rules={nameRules} />
          <TextInput
            control={control}
            name="documentType"
            label="Tipo de documento"
            required
            select
          >
            <MenuItem value="DPI">{DOCUMENT_LABEL.DPI}</MenuItem>
            <MenuItem value="PASSPORT">{DOCUMENT_LABEL.PASSPORT}</MenuItem>
          </TextInput>
          <TextInput
            control={control}
            name="documentNumber"
            label="Número de identificación"
            required
            autoComplete="off"
            rules={documentRules(() => getValues('documentType'))}
          />
          <DateInput
            control={control}
            name="birthDate"
            label="Fecha de nacimiento"
            rules={birthDateRules}
            maxDate={latestBirthDate()}
          />
          <TextInput control={control} name="nit" label="NIT (opcional)" rules={nitRules} autoComplete="off" />
          <TextInput
            control={control}
            name="phone"
            label="Teléfono"
            type="tel"
            required
            rules={phoneRules}
            helperText="Solo dígitos; puede iniciar con +"
          />
          {/* Con type="email" el navegador cambia la ñ del dominio por otro texto y la regla no la detecta. */}
          <TextInput
            control={control}
            name="email"
            label="Correo electrónico"
            required
            rules={emailRules}
            slotProps={{ htmlInput: { inputMode: 'email', autoCapitalize: 'none', spellCheck: false } }}
          />
          <TextInput
            control={control}
            name="address"
            label="Dirección"
            required
            rules={addressRules}
            multiline
            minRows={2}
            sx={{ gridColumn: '1 / -1' }}
          />
        </Box>
        {message && (
          <Alert
            severity={conflict ? 'warning' : 'error'}
            action={
              conflict &&
              onReload && (
                <Button color="inherit" size="small" onClick={() => setConfirmReload(true)}>
                  Cargar datos actuales
                </Button>
              )
            }
          >
            {message}
            {conflict && ' Lo que escribió sigue en pantalla.'}
          </Alert>
        )}
        <Stack direction="row" spacing={1.5}>
          <Button type="submit" variant="contained" loading={mutation.isPending}>
            {submitLabel}
          </Button>
          <Button component={Link} to={cancelTo}>
            Cancelar
          </Button>
        </Stack>
      </Stack>
      {confirmReload && onReload && (
        <ConfirmDialog
          title="Cargar datos actuales"
          confirmLabel="Descartar y cargar"
          onConfirm={onReload}
          onClose={() => setConfirmReload(false)}
        >
          Se descartará lo que escribió y se mostrarán los datos que guardó la otra persona.
        </ConfirmDialog>
      )}
    </Paper>
  );
}
