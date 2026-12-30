import DialogContentText from '@mui/material/DialogContentText';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { errorMessage, hasCode } from '../api/errors';
import { queries } from '../api/queries';
import type { CatalogProduct } from '../api/types';
import { AmountList } from '../shared/AmountList';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { formatRange, formatRate } from '../shared/format';
import { useNotify } from '../shared/notifications';

interface ToggleProductDialogProps {
  product: CatalogProduct;
  onClose: () => void;
}

/** Confirma que un modelo deje de admitir solicitudes nuevas o vuelva a admitirlas. */
export function ToggleProductDialog({ product, onClose }: ToggleProductDialogProps) {
  const queryClient = useQueryClient();
  const notify = useNotify();
  const { id, active, ...values } = product;
  const verb = active ? 'Desactivar' : 'Reactivar';

  const toggle = useMutation({
    mutationFn: () => api.updateProduct(id, { ...values, active: !active }),
    onSuccess: () => {
      notify({
        message: active ? 'Modelo desactivado.' : 'Modelo reactivado. Ya se puede usar en solicitudes nuevas.',
      });
      onClose();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queries.catalog().queryKey });
      void queryClient.invalidateQueries({ queryKey: queries.products().queryKey });
    },
  });

  return (
    <ConfirmDialog
      title={`${verb} ${product.name}`}
      confirmLabel={`${verb} modelo`}
      color="primary"
      onConfirm={() => toggle.mutate()}
      onClose={onClose}
      pending={toggle.isPending}
      // La lista ya se actualizó y hay que partir de la versión nueva.
      blocked={hasCode(toggle.error, 'VERSION_CONFLICT')}
      error={toggle.error ? errorMessage(toggle.error) : undefined}
    >
      {active ? (
        <DialogContentText>
          No se podrán registrar solicitudes nuevas con este modelo. Las que ya están en proceso conservan sus
          condiciones y se pueden aprobar o rechazar.
        </DialogContentText>
      ) : (
        <>
          <DialogContentText sx={{ mb: 1 }}>
            Se podrán registrar solicitudes nuevas con este modelo y sus condiciones actuales. Las que ya están en
            proceso no cambian.
          </DialogContentText>
          <AmountList
            items={[
              { label: 'Tasa anual', value: formatRate(product.annualRate) },
              { label: 'Monto', value: formatRange(product.minAmount, product.maxAmount) },
              { label: 'Plazo', value: `${product.minTerm} a ${product.maxTerm} meses` },
            ]}
          />
        </>
      )}
    </ConfirmDialog>
  );
}
