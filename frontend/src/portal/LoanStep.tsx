import BadgeOutlined from '@mui/icons-material/BadgeOutlined';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import Typography from '@mui/material/Typography';
import { useWatch } from 'react-hook-form';
import type { Product } from '../api/types';
import { ProductChoice } from '../applications/ProductChoice';
import { formatRange } from '../shared/format';
import { AmountInput, TextInput } from '../shared/TextInput';
import { IconList } from './IconList';
import { useRequest } from './request';
import { findProduct, LABELS, requestRules } from './requestForm';
import { FieldRow, Step } from './Step';

/** Primer paso, donde se indica qué préstamo, cuánto, a qué plazo y para qué. */
export function LoanStep({ products }: { products: Product[] }) {
  const { form } = useRequest();
  const { control, clearErrors, getValues } = form;
  const product = findProduct(products, useWatch({ control, name: 'productId' }));
  const rules = requestRules(products, getValues);

  return (
    <Step
      step={0}
      title="¿Qué préstamo necesita?"
      lead="Son cuatro pasos. Podrá revisar todo antes de enviar."
      next="Continuar"
      aside={
        <>
          <Typography component="h2" variant="h2" sx={{ mb: 1.5 }}>
            Antes de empezar
          </Typography>
          <IconList
            items={[
              { icon: BadgeOutlined, text: 'Tenga a mano su DPI o pasaporte' },
              { icon: PersonOutlined, text: 'Debe ser mayor de 18 años' },
              { icon: InfoOutlined, text: 'Enviar la solicitud no significa que el préstamo esté aprobado' },
            ]}
          />
        </>
      }
    >
      <ProductChoice
        control={control}
        name="productId"
        label={LABELS.productId}
        products={products}
        rules={rules.productId}
        // Los errores anteriores se referían a los límites del otro préstamo.
        onChosen={() => clearErrors(['requestedAmount', 'requestedTerm'])}
      />
      <FieldRow>
        <AmountInput
          control={control}
          name="requestedAmount"
          label={LABELS.requestedAmount}
          required
          rules={rules.requestedAmount}
          helperText={product && `De ${formatRange(product.minAmount, product.maxAmount)}`}
        />
        <TextInput
          control={control}
          name="requestedTerm"
          label={LABELS.requestedTerm}
          required
          autoComplete="off"
          rules={rules.requestedTerm}
          helperText={product && `De ${product.minTerm} a ${product.maxTerm} meses`}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
      </FieldRow>
      <TextInput
        control={control}
        name="purpose"
        label={LABELS.purpose}
        required
        autoComplete="off"
        rules={rules.purpose}
      />
    </Step>
  );
}
