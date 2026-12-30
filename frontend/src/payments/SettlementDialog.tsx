import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { errorMessage, hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { LoanDetail, Payment, SettlementQuote } from '../api/types';
import { InstallmentCalendar } from '../loans/InstallmentCalendar';
import { AmountList } from '../shared/AmountList';
import { LoadError, Loading } from '../shared/Feedback';
import { formatDate, formatMoney } from '../shared/format';
import { SidePanel, SidePanelActions, SidePanelBody, SidePanelHeader } from '../shared/SidePanel';
import { color } from '../theme';
import { AllocationDetails } from './AllocationDetails';
import { BalanceChange } from './BalanceChange';
import { ConfirmStep, type ConfirmStepControls } from './ConfirmStep';
import { coveredInstallments, paymentSubtitle } from './paymentText';
import { ReceiptDialog } from './ReceiptDialog';
import { SavedInterest } from './SavedInterest';
import { isDefinitiveRejection, paymentErrorMessage, usePayment } from './usePayment';

export type SettlementStep = 'quote' | 'confirm' | 'receipt';

interface SettlementDialogProps {
  loan: LoanDetail;
  clientName?: string;
  step: SettlementStep;
  onStep: (step: SettlementStep) => void;
  onClose: () => void;
}

/** Liquidación con el importe del servidor, la confirmación y el recibo. No tiene campo de monto. */
export function SettlementDialog({ loan, clientName, step, onStep, onClose }: SettlementDialogProps) {
  const titleId = useId();
  const { attempt, pending, prepareSettlement, confirm, discard } = usePayment(loan.id);
  const { data: quote, error, isFetching, refetch } = useQuery(queries.settlement(loan.id));
  const [message, setMessage] = useState<string | null>(null);
  const [previousAmount, setPreviousAmount] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<Payment | null>(null);

  function onContinue(current: SettlementQuote) {
    setMessage(null);
    prepareSettlement(current);
    onStep('confirm');
  }

  async function onConfirm() {
    setMessage(null);
    try {
      const payment = await confirm();
      if (payment) {
        setReceipt(payment);
        onStep('receipt');
      }
    } catch (failure) {
      if (!isDefinitiveRejection(failure)) {
        setMessage(paymentErrorMessage(failure, 'SETTLEMENT'));
        return;
      }
      // El importe pudo cambiar, así que se pide otra vez y hay que confirmarlo de nuevo.
      const changed = hasCode(failure, 'SETTLEMENT_AMOUNT_CHANGED');
      setPreviousAmount(changed && attempt ? attempt.amount : null);
      setMessage(changed ? null : paymentErrorMessage(failure, 'SETTLEMENT'));
      onStep('quote');
      void refetch();
    }
  }

  // Un intento sin respuesta se conserva y se reintenta desde el aviso general.
  function close() {
    if (attempt && !attempt.unresolved) discard();
    onClose();
  }

  if (receipt) return <ReceiptDialog payment={receipt} clientName={clientName} justRegistered onClose={onClose} />;

  return (
    <SidePanel beside titleId={titleId} onClose={(reason) => reason === 'escapeKeyDown' && !pending && close()}>
      {step === 'confirm' && attempt ? (
        <ConfirmSettlementStep
          loan={loan}
          attempt={attempt}
          titleId={titleId}
          clientName={clientName}
          message={message}
          pending={pending}
          onConfirm={() => void onConfirm()}
          onBack={() => {
            setMessage(null);
            onStep('quote');
          }}
          onClose={close}
        />
      ) : (
        <>
          <QuoteHeader titleId={titleId} subtitle={paymentSubtitle(loan.id, clientName)} />
          <SidePanelBody>
            {message && <Alert severity="error">{message}</Alert>}
            {isFetching ? (
              <div>
                <Typography sx={{ mb: 1 }}>Calculando el importe de hoy</Typography>
                <Loading label="Calculando el importe de hoy" rows={3} />
              </div>
            ) : error ? (
              hasCode(error, 'SETTLEMENT_NOT_APPLICABLE', 'LOAN_NOT_ACTIVE', 'NOT_FOUND') ? (
                <Alert severity="info">{errorMessage(error)}</Alert>
              ) : (
                <LoadError error={error} onRetry={() => void refetch()} />
              )
            ) : (
              quote && <Quote loan={loan} quote={quote} previousAmount={previousAmount} />
            )}
          </SidePanelBody>
          <SidePanelActions>
            <Button onClick={close}>Cancelar</Button>
            <Button
              variant="contained"
              disabled={isFetching || Boolean(error) || !quote}
              onClick={() => quote && onContinue(quote)}
            >
              {previousAmount === null ? 'Continuar' : 'Continuar con el importe actual'}
            </Button>
          </SidePanelActions>
        </>
      )}
    </SidePanel>
  );
}

function QuoteHeader({ titleId, subtitle }: { titleId: string; subtitle: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return <SidePanelHeader id={titleId} ref={heading} title="Liquidar préstamo" subtitle={subtitle} />;
}

interface QuoteProps {
  loan: LoanDetail;
  quote: SettlementQuote;
  previousAmount: number | null;
}

function Quote({ loan, quote, previousAmount }: QuoteProps) {
  const narrow = useMediaQuery(useTheme().breakpoints.down('md'));
  const { amount, date, allocations, allocationTotals, interestWaived } = quote;
  return (
    <>
      {previousAmount !== null && (
        <>
          <Alert severity="warning">
            <AlertTitle>El importe cambió y no se registró nada</AlertTitle>
            El préstamo tuvo un movimiento o cambió la fecha mientras usted confirmaba. Devuelva la diferencia o pida lo
            que falte antes de continuar.
          </Alert>
          <BalanceChange
            before={previousAmount}
            after={amount}
            beforeLabel="Importe anterior"
            afterLabel="Importe actual"
          />
        </>
      )}
      <Box
        component="dl"
        sx={{
          m: 0,
          px: 1.75,
          py: 1.5,
          border: `1px solid ${color.gray200}`,
          borderRadius: '6px',
          bgcolor: color.gray50,
          '& dt': { fontWeight: 600 },
          '& dd': { m: 0 },
        }}
      >
        <dt>Efectivo por recibir</dt>
        <Box component="dd" sx={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.015em' }}>
          {formatMoney(amount)}
        </Box>
        <Box component="dd" sx={{ mt: 0.5, color: 'text.secondary' }}>
          Importe calculado para hoy, {formatDate(date)}. No se puede cambiar.
        </Box>
      </Box>
      <div>
        <Typography component="h3" variant="h3" sx={{ mb: 0.5 }}>
          Qué se cobra
        </Typography>
        <AmountList
          items={[
            { label: 'Capital', value: formatMoney(allocationTotals.principal) },
            { label: 'Interés', value: formatMoney(allocationTotals.interest) },
          ]}
        />
        <Typography variant="body2" sx={{ mt: 0.75, color: 'text.secondary' }}>
          Incluye lo pendiente hasta la cuota en curso y el capital de las cuotas siguientes.
        </Typography>
      </div>
      <SavedInterest label="Interés que ya no se cobra" amount={interestWaived} />
      <AllocationDetails allocations={allocations} totals={allocationTotals} />
      {narrow && (
        <div>
          <Typography component="h3" variant="h3" sx={{ mb: 1 }}>
            Cuotas que se liquidan
          </Typography>
          <InstallmentCalendar loan={loan} allocations={allocations} />
        </div>
      )}
    </>
  );
}

function ConfirmSettlementStep({ loan, ...controls }: ConfirmStepControls & { loan: LoanDetail }) {
  const { amount, quote } = controls.attempt;
  return (
    <ConfirmStep
      {...controls}
      title={`Confirmar liquidación de ${formatMoney(amount)}`}
      backLabel="Volver"
      confirmLabel="Confirmar liquidación"
    >
      {quote && (
        <>
          {/* Liquidar siempre deja el préstamo sin saldo. */}
          <BalanceChange
            before={coveredInstallments(controls.attempt) && loan.principalBalance}
            after={0}
            afterLabel="Saldo después de liquidar"
          />
          <AmountList
            items={[
              { label: 'Capital', value: formatMoney(quote.allocationTotals.principal) },
              { label: 'Interés', value: formatMoney(quote.allocationTotals.interest) },
              { label: 'Interés que ya no se cobra', value: formatMoney(quote.interestWaived) },
            ]}
          />
        </>
      )}
      <AmountList items={[{ label: 'Efectivo por recibir', value: formatMoney(amount), total: true }]} />
      <Typography>
        El préstamo quedará <b>pagado</b> y no tendrá más cuotas. Cuente el efectivo antes de confirmar, porque solo
        un supervisor puede revertir la operación.
      </Typography>
    </ConfirmStep>
  );
}
