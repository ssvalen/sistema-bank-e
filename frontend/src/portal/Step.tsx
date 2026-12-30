import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useState, type ReactNode } from 'react';
import { useFormState } from 'react-hook-form';
import { ErrorSummary } from '../shared/ErrorSummary';
import { PortalHeading } from './PortalHeading';
import { useRequest } from './request';
import { LABELS, STEPS } from './requestForm';
import { SubmitProblem } from './SubmitProblem';

interface StepProps {
  step: number;
  title: string;
  lead: string;
  children: ReactNode;
  aside: ReactNode;
  next: string;
}

/** Formulario de un paso. Solo avanza cuando sus campos son correctos. */
export function Step({ step, title, lead, children, aside, next }: StepProps) {
  const { form, advance } = useRequest();
  const { fields } = STEPS[step];
  const { errors } = useFormState({ control: form.control, name: fields });
  const wrong = fields.filter((name) => errors[name]);
  // El servidor pudo rechazar datos de este paso y entonces ya se llega con errores.
  const [tried, setTried] = useState(wrong.length > 0);

  async function submit() {
    setTried(true);
    if (await form.trigger(fields, { shouldFocus: true })) advance(step + 1);
  }

  return (
    <>
      <PortalHeading title={title}>{lead}</PortalHeading>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 290px' },
          gap: { xs: 4, md: 5 },
          alignItems: 'start',
        }}
      >
        <Box
          component="form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
          sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}
        >
          <SubmitProblem />
          {tried && (
            <ErrorSummary
              title={`Falta corregir ${wrong.length === 1 ? '1 dato' : `${wrong.length} datos`}`}
              fields={wrong.map((name) => ({ name, label: LABELS[name] }))}
              onSelect={form.setFocus}
            />
          )}
          {children}
          <Box sx={{ display: 'flex', gap: 1.5, mt: 1, '& > *': { flex: { xs: 1, sm: 'none' } } }}>
            {step > 0 && (
              <Button variant="outlined" onClick={() => advance(step - 1)}>
                Volver
              </Button>
            )}
            <Button type="submit" variant="contained">
              {next}
            </Button>
          </Box>
        </Box>
        <Box
          component="aside"
          aria-label={step === 0 ? 'Antes de empezar' : 'Su solicitud'}
          sx={{ borderTop: '3px solid', borderColor: 'text.primary', pt: 1.5 }}
        >
          {aside}
        </Box>
      </Box>
    </>
  );
}

/** Dos campos por fila cuando hay espacio. */
export function FieldRow({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        gap: '20px 16px',
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
  );
}
