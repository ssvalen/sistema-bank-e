import Check from '@mui/icons-material/Check';
import ContentCopyOutlined from '@mui/icons-material/ContentCopyOutlined';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import PrintOutlined from '@mui/icons-material/PrintOutlined';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import { useState } from 'react';
import { color } from '../theme';
import { IconList } from './IconList';
import { PortalHeading } from './PortalHeading';
import { useRequest } from './request';

/** Muestra el código una sola vez. No se guarda en el navegador ni en la dirección. */
export function TrackingCodePage({ code }: { code: string }) {
  const { finish } = useRequest();
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied('Código copiado');
    } catch {
      setCopied('No se pudo copiar. Seleccione el código o escríbalo.');
    }
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 3, maxWidth: 600, mx: 'auto' }}>
      <div>
        <Check sx={{ fontSize: 32, color: 'primary.main', mb: 1, displayPrint: 'none' }} />
        <PortalHeading title="Recibimos su solicitud">
          Guarde este código ahora. Es la única forma de consultar el estado y <b>no se volverá a mostrar</b>.
        </PortalHeading>
      </div>
      <Box
        component="section"
        aria-label="Código de seguimiento"
        sx={{ p: { xs: 2, md: 2.5 }, border: `2px solid ${color.indigo900}`, borderRadius: '8px' }}
      >
        <Box
          component="p"
          translate="no"
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: 2,
            m: 0,
            fontSize: { xs: '1.375rem', md: '1.5rem' },
            fontWeight: 650,
            letterSpacing: '0.06em',
            lineHeight: 1.6,
          }}
        >
          {code.split('-').map((group, index) => (
            <span key={index}>{group}</span>
          ))}
        </Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5, displayPrint: 'none' }}>
          <Button variant="contained" startIcon={<ContentCopyOutlined />} onClick={() => void copy()}>
            Copiar código
          </Button>
          <Button variant="outlined" startIcon={<PrintOutlined />} onClick={() => window.print()}>
            Imprimir
          </Button>
        </Box>
        <Box role="status" sx={{ '&:not(:empty)': { mt: 1.25 }, displayPrint: 'none' }}>
          {copied}
        </Box>
      </Box>
      <IconList
        items={[
          { icon: InfoOutlined, text: 'No se envía por correo ni por mensaje' },
          { icon: InfoOutlined, text: 'No lo comparta, porque quien lo tenga puede ver el estado de su solicitud' },
          { icon: InfoOutlined, text: 'Antes de aprobar un préstamo comprobamos la identidad de la persona' },
        ]}
      />
      <Box sx={{ displayPrint: 'none' }}>
        <FormControlLabel
          label="Ya guardé mi código"
          control={<Checkbox checked={saved} onChange={(event) => setSaved(event.target.checked)} />}
          sx={{ minHeight: 48 }}
        />
        <Box sx={{ mt: 1.5 }}>
          <Button variant="contained" disabled={!saved} onClick={finish}>
            Terminar
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
