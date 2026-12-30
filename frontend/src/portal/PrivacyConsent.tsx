import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { FieldMessage } from '../shared/FieldMessage';
import { StatusChip } from '../shared/StatusChip';
import { color } from '../theme';
import { CONSENT_ID, NOTICE_ID } from './consentIds';
import { portalQueries, type PrivacyNotice } from './portalApi';
import { useRequest } from './request';

const ERROR_ID = 'error-aviso';

/** Texto del aviso y su aceptación, que vale solo para la versión mostrada. */
export function PrivacyConsent({ notice }: { notice: PrivacyNotice }) {
  const { accepted, accept, outdated, problem, sending } = useRequest();
  const { refetch, isFetching } = useQuery({ ...portalQueries.info, enabled: false });
  const missing = problem?.kind === 'consent';

  return (
    <Box component="section" aria-labelledby="titulo-aviso">
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.25 }}>
        <Typography component="h2" variant="h2" id="titulo-aviso">
          Aviso de privacidad
        </Typography>
        {outdated !== null && outdated !== notice.version && <StatusChip tone="open" label="Texto nuevo" />}
      </Box>
      {outdated === notice.version ? (
        <Alert severity="error">
          No pudimos cargar el aviso nuevo.
          <Box sx={{ mt: 1.5 }}>
            <Button variant="outlined" loading={isFetching} onClick={() => void refetch()}>
              Intentar de nuevo
            </Button>
          </Box>
        </Alert>
      ) : (
        <>
          <Box
            id={NOTICE_ID}
            role="region"
            aria-label="Texto del aviso de privacidad"
            tabIndex={0}
            sx={{
              maxHeight: 260,
              overflowY: 'auto',
              px: 2,
              py: 1.5,
              border: `1px solid ${color.gray400}`,
              borderRadius: '6px',
              bgcolor: color.gray50,
              overflowWrap: 'anywhere',
              whiteSpace: 'pre-line',
              '& p': { m: 0 },
              '& p + p': { mt: 1.5 },
            }}
          >
            {notice.text
              .trim()
              .split(/\r?\n[ \t]*\r?\n\s*/)
              .map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
          </Box>
          <FormControlLabel
            label="Leí y acepto el aviso de privacidad"
            sx={{ mt: 1, mr: 0, minHeight: 48 }}
            control={
              <Checkbox
                checked={accepted === notice.version}
                disabled={sending}
                onChange={(event) => accept(event.target.checked ? notice.version : null)}
                slotProps={{
                  input: {
                    id: CONSENT_ID,
                    'aria-invalid': missing || undefined,
                    'aria-describedby': missing ? ERROR_ID : undefined,
                  },
                }}
              />
            }
          />
          {missing && (
            <FormHelperText error id={ERROR_ID} sx={{ mt: 0 }}>
              <FieldMessage>Marque la casilla para poder enviar la solicitud</FieldMessage>
            </FormHelperText>
          )}
        </>
      )}
    </Box>
  );
}
