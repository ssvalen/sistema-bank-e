import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext } from 'react-router';
import { queries } from '../api/queries';
import type { Client, LoanSummary } from '../api/types';
import { Facts } from '../shared/Facts';
import { Empty, LoadError, Loading } from '../shared/Feedback';
import { formatDate, formatMoney, formatMonths, formatRate } from '../shared/format';
import { LoanStatusChips } from '../shared/StatusChip';

export function ClientLoansTab() {
  const client = useOutletContext<Client>();
  const { data, error, refetch } = useQuery(queries.clientLoans(client.id));

  if (error) return <LoadError error={error} onRetry={() => void refetch()} />;
  if (!data) return <Loading label="Cargando préstamos" />;
  if (data.length === 0) {
    return <Empty title="Este cliente no tiene préstamos">Se crean al aprobar una solicitud.</Empty>;
  }
  return (
    <Stack component="ul" aria-label="Préstamos" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0 }}>
      {data.map((loan) => (
        <li key={loan.id}>
          <LoanCard loan={loan} />
        </li>
      ))}
    </Stack>
  );
}

function LoanCard({ loan }: { loan: LoanSummary }) {
  return (
    <Paper component="article" variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography component="h2" variant="h2" sx={{ mr: 1 }}>
            Préstamo {loan.id}
          </Typography>
          <LoanStatusChips loan={loan} />
        </Stack>
        <Facts
          items={[
            { label: 'Saldo pendiente', value: formatMoney(loan.principalBalance) },
            { label: 'Importe vencido', value: formatMoney(loan.overdueAmount) },
            { label: 'Capital', value: formatMoney(loan.principal) },
            { label: 'Cuota mensual', value: formatMoney(loan.installmentAmount) },
            { label: 'Tasa anual', value: formatRate(loan.annualRate) },
            { label: 'Plazo', value: formatMonths(loan.termMonths) },
            { label: 'Fecha de desembolso', value: formatDate(loan.disbursementDate) },
          ]}
        />
        <Button
          component={Link}
          to={`/prestamos/${loan.id}`}
          variant="outlined"
          sx={{ alignSelf: 'flex-start' }}
          aria-label={`Ver cronograma y pagos del préstamo ${loan.id}`}
        >
          Ver cronograma y pagos
        </Button>
      </Stack>
    </Paper>
  );
}
