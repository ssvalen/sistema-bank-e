import MenuItem from '@mui/material/MenuItem';
import { useEffect, useEffectEvent } from 'react';
import { useWatch } from 'react-hook-form';
import type { Product } from '../api/types';
import { latestBirthDate } from '../clients/clientFields';
import { DateInput } from '../shared/DateInput';
import { DOCUMENT_LABEL } from '../shared/labels';
import { TextInput } from '../shared/TextInput';
import { LoanSummary } from './LoanSummary';
import { useRequest } from './request';
import { LABELS, requestRules } from './requestForm';
import { FieldRow, Step } from './Step';

/** Segundo paso, con la identidad de la persona. Nunca indica si ya es cliente. */
export function PersonStep({ products }: { products: Product[] }) {
  const { form } = useRequest();
  const { control, getValues } = form;
  const rules = requestRules(products, getValues);
  const documentType = useWatch({ control, name: 'documentType' });
  const reviewDocument = useEffectEvent(() => {
    if (form.getFieldState('documentNumber').invalid) void form.trigger('documentNumber');
  });
  useEffect(() => reviewDocument(), [documentType]);

  return (
    <Step
      step={1}
      title="Sus datos"
      lead="Escríbalos como aparecen en su documento."
      next="Continuar"
      aside={<LoanSummary products={products} />}
    >
      <FieldRow>
        <TextInput
          control={control}
          name="firstName"
          label={LABELS.firstName}
          required
          rules={rules.firstName}
          autoComplete="given-name"
        />
        <TextInput
          control={control}
          name="lastName"
          label={LABELS.lastName}
          required
          rules={rules.lastName}
          autoComplete="family-name"
        />
        <TextInput control={control} name="documentType" label={LABELS.documentType} required select>
          <MenuItem value="DPI">{DOCUMENT_LABEL.DPI}</MenuItem>
          <MenuItem value="PASSPORT">{DOCUMENT_LABEL.PASSPORT}</MenuItem>
        </TextInput>
        <TextInput
          control={control}
          name="documentNumber"
          label={LABELS.documentNumber}
          required
          autoComplete="off"
          rules={rules.documentNumber}
          helperText={documentType === 'DPI' ? 'DPI de 13 dígitos, sin espacios' : 'De 6 a 20 letras o números'}
        />
        <DateInput
          control={control}
          name="birthDate"
          label={LABELS.birthDate}
          rules={rules.birthDate}
          maxDate={latestBirthDate()}
          helperText="Día/mes/año, por ejemplo 08/05/1986"
        />
        <TextInput control={control} name="nit" label={LABELS.nit} rules={rules.nit} autoComplete="off" />
      </FieldRow>
    </Step>
  );
}
