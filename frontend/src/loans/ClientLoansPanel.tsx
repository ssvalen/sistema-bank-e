import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router';
import { queries } from '../api/queries';
import type { LoanSummary } from '../api/types';
import { LoadError, Loading } from '../shared/Feedback';
import { formatMoney } from '../shared/format';
import { Panel } from '../shared/Panel';
import { LoanConditionChip } from '../shared/StatusChip';
import { color } from '../theme';

/** Préstamos activos de un cliente, para verlos sin salir de sus datos. */
export function ClientLoansPanel({ clientId }: { clientId: number }) {
  const { data, error, refetch } = useQuery(queries.clientLoans(clientId));
  const active = data?.filter((loan) => loan.status === 'ACTIVE') ?? [];

  return (
    <Panel
      title="Préstamos"
      action={
        data &&
        data.length > 0 && (
          <Button component={RouterLink} to={`/clientes/${clientId}/prestamos`} size="small">
            Ver todos
          </Button>
        )
      }
    >
      {error ? (
        <Box sx={{ p: 2 }}>
          <LoadError error={error} onRetry={() => void refetch()} />
        </Box>
      ) : !data ? (
        <Loading label="Cargando préstamos" rows={2} />
      ) : active.length === 0 ? (
        <Typography sx={{ px: 2.25, py: 2, color: 'text.secondary' }}>{withoutActive(data.length)}</Typography>
      ) : (
        <Box component="ul" aria-label="Préstamos activos" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {active.map((loan) => (
            <ActiveLoan key={loan.id} loan={loan} />
          ))}
        </Box>
      )}
    </Panel>
  );
}

function withoutActive(paid: number): string {
  if (paid === 0) return 'No tiene préstamos.';
  return paid === 1 ? '1 préstamo pagado.' : `${paid} préstamos pagados.`;
}

function ActiveLoan({ loan }: { loan: LoanSummary }) {
  const overdue = loan.paymentCondition === 'OVERDUE';
  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gap: 0.5,
        px: 2,
        py: 1.5,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: overdue ? color.red50 : undefined,
        '&:last-of-type': { borderBottom: 0 },
        '& > div': { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 },
      }}
    >
      <div>
        <Link component={RouterLink} to={`/prestamos/${loan.id}`} sx={{ fontWeight: 600, py: 0.25 }}>
          Préstamo {loan.id}
        </Link>
        <LoanConditionChip loan={loan} />
      </div>
      {overdue && <Amount label="Vencido" value={loan.overdueAmount} />}
      <Amount label="Saldo" value={loan.principalBalance} />
    </Box>
  );
}

function Amount({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {label}
      </Box>
      <Box component="span" sx={{ fontWeight: 600 }}>
        {formatMoney(value)}
      </Box>
    </div>
  );
}
