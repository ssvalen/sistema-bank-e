import type { Installment, LoanDetail } from '../api/types';
import { formatDate, formatMoney } from '../shared/format';
import { INSTALLMENT_STATUS_LABEL } from '../shared/labels';
import { Panel } from '../shared/Panel';
import { ResponsiveTable, type Column } from '../shared/ResponsiveTable';
import { isOverdue } from './overdue';

export function ScheduleTable({ loan }: { loan: LoanDetail }) {
  const columns: Column<Installment>[] = [
    { header: 'Cuota', render: ({ number }) => number },
    { header: 'Vencimiento', render: ({ dueDate }) => formatDate(dueDate) },
    {
      header: 'Estado',
      render: (installment) =>
        INSTALLMENT_STATUS_LABEL[installment.status] + (isOverdue(installment, loan) ? ', en atraso' : ''),
    },
    { header: 'Capital', numeric: true, render: ({ principalDue }) => formatMoney(principalDue) },
    { header: 'Interés', numeric: true, render: ({ interestDue }) => formatMoney(interestDue) },
    { header: 'Total', numeric: true, render: ({ totalDue }) => formatMoney(totalDue) },
    { header: 'Capital pagado', numeric: true, render: ({ principalPaid }) => formatMoney(principalPaid) },
    { header: 'Interés pagado', numeric: true, render: ({ interestPaid }) => formatMoney(interestPaid) },
    { header: 'Por pagar', numeric: true, render: ({ pendingAmount }) => formatMoney(pendingAmount) },
  ];
  return (
    <Panel>
      <ResponsiveTable
        label="Cronograma de cuotas"
        columns={columns}
        rows={loan.schedule}
        compact
        rowKey={({ number }) => number}
        overdue={(installment) => isOverdue(installment, loan)}
      />
    </Panel>
  );
}
