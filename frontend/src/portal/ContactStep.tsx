import type { Product } from '../api/types';
import { AmountInput, TextInput } from '../shared/TextInput';
import { LoanSummary } from './LoanSummary';
import { useRequest } from './request';
import { LABELS, requestRules } from './requestForm';
import { FieldRow, Step } from './Step';

/** Tercer paso, con el contacto de la persona y cuánto gana. */
export function ContactStep({ products }: { products: Product[] }) {
  const { form } = useRequest();
  const { control, getValues } = form;
  const rules = requestRules(products, getValues);

  return (
    <Step
      step={2}
      title="Contacto e ingresos"
      lead="Para poder comunicarnos con usted y revisar la solicitud."
      next="Revisar solicitud"
      aside={<LoanSummary products={products} />}
    >
      <FieldRow>
        <TextInput
          control={control}
          name="phone"
          label={LABELS.phone}
          type="tel"
          required
          rules={rules.phone}
          autoComplete="tel"
          helperText="De 8 a 15 dígitos, sin espacios"
        />
        {/* Con type="email" el navegador cambia la ñ del dominio por otro texto y la regla no la detecta. */}
        <TextInput
          control={control}
          name="email"
          label={LABELS.email}
          required
          rules={rules.email}
          autoComplete="email"
          slotProps={{ htmlInput: { inputMode: 'email', autoCapitalize: 'none', spellCheck: false } }}
        />
      </FieldRow>
      <TextInput
        control={control}
        name="address"
        label={LABELS.address}
        required
        rules={rules.address}
        autoComplete="street-address"
        multiline
        minRows={2}
      />
      <FieldRow>
        <TextInput
          control={control}
          name="occupation"
          label={LABELS.occupation}
          required
          rules={rules.occupation}
          autoComplete="off"
        />
        <AmountInput
          control={control}
          name="monthlyIncome"
          label={LABELS.monthlyIncome}
          required
          rules={rules.monthlyIncome}
        />
      </FieldRow>
    </Step>
  );
}
