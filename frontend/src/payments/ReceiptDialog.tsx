import PrintOutlined from '@mui/icons-material/PrintOutlined';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import GlobalStyles from '@mui/material/GlobalStyles';
import { useEffect, useId, useRef } from 'react';
import type { Payment } from '../api/types';
import { BrandMark } from '../layout/BrandMark';
import { AmountList } from '../shared/AmountList';
import { Facts } from '../shared/Facts';
import { formatInstant, formatMoney } from '../shared/format';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { color } from '../theme';
import { AllocationTable } from './AllocationTable';

// Al imprimir solo queda el documento, sin el panel ni la página de fondo.
const PRINT_STYLES = (
  <GlobalStyles
    styles={{
      '@page': { margin: '18mm' },
      '@media print': {
        'html, body': { background: '#ffffff !important', overflow: 'visible !important', padding: '0 !important' },
        '#root, .no-imprimir, .MuiBackdrop-root': { display: 'none !important' },
        '.panel-recibo, .panel-recibo > .MuiDrawer-paper, .panel-recibo .cuerpo-panel': {
          position: 'static !important',
          display: 'block !important',
          width: 'auto !important',
          height: 'auto !important',
          padding: '0 !important',
          overflow: 'visible !important',
          transform: 'none !important',
          boxShadow: 'none !important',
        },
        '.panel-recibo .recibo': { border: '0 !important', padding: '0 !important' },
        '.panel-recibo .firma': { display: 'block !important' },
        // Sin esto Chrome quita los fondos de la tabla y del signo.
        '.panel-recibo .recibo *': { printColorAdjust: 'exact' },
      },
    }}
  />
);

interface ReceiptDialogProps {
  payment: Payment;
  clientName?: string;
  justRegistered?: boolean;
  onClose: () => void;
}

/** Recibo de un pago, listo para imprimir. */
export function ReceiptDialog({ payment, clientName, justRegistered = false, onClose }: ReceiptDialogProps) {
  const titleId = useId();
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => title.current?.focus(), []);

  return (
    <SidePanel titleId={titleId} className="panel-recibo" onClose={onClose}>
      {PRINT_STYLES}
      <SidePanelHeader id={titleId} ref={title} title={`Recibo de pago ${payment.id}`} />
      <SidePanelBody>
        {justRegistered && (
          <Alert severity="success" className="no-imprimir">
            El pago quedó registrado.
          </Alert>
        )}
        <Box
          component="article"
          className="recibo"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 2.25,
            p: { xs: 2, md: 3 },
            border: `1px solid ${color.gray300}`,
            borderRadius: '4px',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 2,
              pb: 1.75,
              borderBottom: `2px solid ${color.indigo900}`,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, color: color.indigo900, fontWeight: 650 }}>
              <BrandMark />
              Gestión de préstamos
            </Box>
            <Box sx={{ color: 'text.secondary', textAlign: 'right' }}>
              Recibo
              <Box sx={{ color: 'text.primary', fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.2 }}>
                {payment.id}
              </Box>
            </Box>
          </Box>
          <Box
            component="dl"
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 2,
              m: 0,
              '& dt': { color: 'text.secondary' },
              '& dd': { m: 0, fontWeight: 600 },
            }}
          >
            <div>
              <dt>Monto recibido</dt>
              <Box component="dd" sx={{ fontSize: '1.75rem', letterSpacing: '-0.015em', lineHeight: 1.2 }}>
                {formatMoney(payment.amount)}
              </Box>
            </div>
            <Box sx={{ textAlign: 'right' }}>
              <dt>Forma de pago</dt>
              <dd>Efectivo</dd>
            </Box>
          </Box>
          <Facts
            items={[
              { label: 'Fecha', value: formatInstant(payment.paidAt) },
              { label: 'Cajero', value: payment.receivedBy },
              ...(clientName ? [{ label: 'Cliente', value: clientName }] : []),
              { label: 'Préstamo', value: payment.loanId },
            ]}
          />
          <AllocationTable allocations={payment.allocations} totals={payment.allocationTotals} />
          <AmountList
            items={[{ label: 'Saldo pendiente', value: formatMoney(payment.principalBalanceAfter), total: true }]}
          />
          <Box
            className="firma"
            sx={{ display: 'none', width: 240, mt: 7, pt: 0.75, borderTop: '1px solid #000000' }}
          >
            Firma del cajero
          </Box>
        </Box>
      </SidePanelBody>
      <SidePanelActions>
        <Button onClick={onClose}>Cerrar</Button>
        <Button variant="contained" startIcon={<PrintOutlined />} onClick={() => window.print()}>
          Imprimir recibo
        </Button>
      </SidePanelActions>
    </SidePanel>
  );
}
