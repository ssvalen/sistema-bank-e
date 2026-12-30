import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { hasCode } from '../api/errors';
import type { Client, ClientInput } from '../api/types';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { DateInput } from '../shared/DateInput';
import { ErrorSummary } from '../shared/ErrorSummary';
import { applyServerErrors } from '../shared/forms';
import { FormSection } from '../shared/FormSection';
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

const LABELS: Record<keyof ClientFormValues, string> = {
  firstName: 'Nombre',
  lastName: 'Apellido',
  documentType: 'Tipo de documento',
  documentNumber: 'Número de identificación',
  birthDate: 'Fecha de nacimiento',
  nit: 'NIT (opcional)',
  phone: 'Teléfono',
  email: 'Correo electrónico',
  address: 'Dirección',
};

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

/** Formulario de alta y edición de un cliente. */
export function ClientForm({ defaultValues, submitLabel, cancelTo, save, onSaved, onReload }: ClientFormProps) {
  const { control, handleSubmit, setError, getValues, setFocus, trigger, formState } = useForm<ClientFormValues>({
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
  const names = Object.keys(LABELS) as (keyof ClientFormValues)[];
  const wrong = formState.isSubmitted ? names.filter((name) => formState.errors[name]) : [];

  return (
    <Paper
      component="form"
      variant="outlined"
      noValidate
      onSubmit={handleSubmit((values) => mutation.mutate(toClientInput(values)))}
      sx={{ overflow: 'clip' }}
    >
      {(wrong.length > 0 || message) && (
        <Box sx={{ display: 'grid', gap: 1.5, px: { xs: 2, lg: 2.25 }, pt: 2 }}>
          <ErrorSummary fields={wrong.map((name) => ({ name, label: LABELS[name] }))} onSelect={setFocus} />
          {message && (
            <Alert severity={conflict ? 'warning' : 'error'}>
              <AlertTitle sx={{ mb: 0 }}>{message}</AlertTitle>
              {conflict && 'Lo que escribió sigue en pantalla.'}
              {conflict && onReload && (
                <Box sx={{ mt: 1 }}>
                  <Button variant="outlined" size="small" onClick={() => setConfirmReload(true)}>
                    Cargar datos actuales
                  </Button>
                </Box>
              )}
            </Alert>
          )}
        </Box>
      )}
      <FormSection title="Identificación" description="Como aparece en el documento.">
        <TextInput control={control} name="firstName" label={LABELS.firstName} required rules={nameRules} autoFocus />
        <TextInput control={control} name="lastName" label={LABELS.lastName} required rules={nameRules} />
        <TextInput control={control} name="documentType" label={LABELS.documentType} required select>
          <MenuItem value="DPI">{DOCUMENT_LABEL.DPI}</MenuItem>
          <MenuItem value="PASSPORT">{DOCUMENT_LABEL.PASSPORT}</MenuItem>
        </TextInput>
        <TextInput
          control={control}
          name="documentNumber"
          label={LABELS.documentNumber}
          required
          autoComplete="off"
          rules={documentRules(() => getValues('documentType'))}
          helperText={documentType === 'DPI' ? 'DPI de 13 dígitos, sin espacios' : 'De 6 a 20 letras o números'}
        />
        <DateInput
          control={control}
          name="birthDate"
          label={LABELS.birthDate}
          rules={birthDateRules}
          maxDate={latestBirthDate()}
          helperText="Día/mes/año. Debe ser mayor de 18 años"
        />
        <TextInput control={control} name="nit" label={LABELS.nit} rules={nitRules} autoComplete="off" />
      </FormSection>
      <FormSection title="Contacto" description="Para avisos sobre sus préstamos.">
        <TextInput
          control={control}
          name="phone"
          label={LABELS.phone}
          type="tel"
          required
          rules={phoneRules}
          helperText="Solo dígitos. Puede iniciar con +"
        />
        {/* Con type="email" el navegador cambia la ñ del dominio por otro texto y la regla no la detecta. */}
        <TextInput
          control={control}
          name="email"
          label={LABELS.email}
          required
          rules={emailRules}
          slotProps={{ htmlInput: { inputMode: 'email', autoCapitalize: 'none', spellCheck: false } }}
        />
        <TextInput
          control={control}
          name="address"
          label={LABELS.address}
          required
          rules={addressRules}
          multiline
          minRows={2}
          sx={{ gridColumn: '1 / -1' }}
        />
      </FormSection>
      <Box
        sx={{
          position: 'sticky',
          bottom: 0,
          zIndex: 1,
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 1,
          px: { xs: 2, lg: 2.25 },
          py: 1.5,
          mt: '-1px',
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
          '& > *': { flex: { xs: 1, md: 'none' } },
        }}
      >
        <Button component={Link} to={cancelTo}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" loading={mutation.isPending}>
          {submitLabel}
        </Button>
      </Box>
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
