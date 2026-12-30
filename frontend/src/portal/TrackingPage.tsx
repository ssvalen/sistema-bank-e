import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ApiError } from '../api/errors';
import { rules } from '../shared/forms';
import { TextInput } from '../shared/TextInput';
import { ContactOptions } from './Contact';
import { portalApi, portalQueries } from './portalApi';
import { PortalHeading } from './PortalHeading';
import { StatusResult } from './StatusResult';

/** Consulta el estado con el código, que no se guarda en ninguna parte. */
export function TrackingPage() {
  const { data: info } = useQuery(portalQueries.info);
  const { control, handleSubmit, setError, reset } = useForm({ defaultValues: { code: '' } });
  const lookup = useMutation({
    mutationFn: (code: string) => portalApi.status(code),
    gcTime: 0,
    onSuccess: () => reset(),
    onError: (error) => {
      // Un código mal escrito recibe la misma respuesta que uno que no existe.
      if (error instanceof ApiError && [400, 404, 413].includes(error.status)) {
        setError(
          'code',
          { type: 'server', message: 'No encontramos una solicitud con ese código. Revise que esté completo.' },
          { shouldFocus: true },
        );
      }
    },
  });

  if (lookup.data) return <StatusResult status={lookup.data.status} info={info} onAnother={() => lookup.reset()} />;

  const failure = lookup.error;
  const limited = failure instanceof ApiError && failure.status === 429;
  const unavailable = failure && !(failure instanceof ApiError && [400, 404, 413].includes(failure.status));

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3, maxWidth: 600, mx: 'auto' }}>
      <PortalHeading title="Consulte su solicitud">Escriba el código que recibió al enviarla.</PortalHeading>
      {unavailable && (
        <Alert severity={limited ? 'warning' : 'error'}>
          <AlertTitle>
            {limited ? 'Hay demasiadas consultas desde su conexión' : 'No pudimos consultar el estado'}
          </AlertTitle>
          {limited ? 'Espere un momento e intente de nuevo. ' : 'Revise su conexión o intente más tarde. '}
          Su solicitud no cambia por esto.
        </Alert>
      )}
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(({ code }) => lookup.mutate(code.trim()))}
        sx={{ display: 'grid', gap: 2.5, justifyItems: 'start' }}
      >
        <TextInput
          control={control}
          name="code"
          label="Código de seguimiento"
          helperText="Puede escribirlo con o sin espacios"
          required
          autoComplete="off"
          rules={rules((value) => value.trim() !== '' || 'Escriba el código de seguimiento')}
          slotProps={{ htmlInput: { maxLength: 100, autoCapitalize: 'characters', spellCheck: false } }}
        />
        <Button type="submit" variant="contained" loading={lookup.isPending}>
          Consultar estado
        </Button>
      </Box>
      <Box component="section" sx={{ pt: 2.5, borderTop: 1, borderColor: 'divider' }}>
        <Typography component="h2" variant="h2" sx={{ mb: 0.5 }}>
          ¿Perdió su código?
        </Typography>
        <Typography>
          El código no se puede recuperar.
          {info && (info.contactPhone || info.contactEmail) && (
            <>
              {' '}
              Para preguntar por su solicitud, comuníquese con nosotros por medio de <ContactOptions {...info} />.
            </>
          )}
        </Typography>
      </Box>
    </Box>
  );
}
