import type { Product } from '../api/types';
import { termWithin } from '../applications/productLimits';
import {
  addressRules,
  birthDateRulesFor,
  documentRules,
  emailRules,
  EMPTY_CLIENT,
  nameRules,
  nitRules,
  phoneRules,
  toClientInput,
  type ClientFormValues,
} from '../clients/clientFields';
import { parseAmount, validateAmount } from '../shared/amount';
import { formatRange } from '../shared/format';
import { maxLength, required, rules } from '../shared/forms';
import type { PublicApplicationInput } from './portalApi';

export interface RequestValues extends ClientFormValues {
  productId: string;
  requestedAmount: string;
  requestedTerm: string;
  purpose: string;
  occupation: string;
  monthlyIncome: string;
}

export type RequestField = keyof RequestValues;

export const EMPTY_REQUEST: RequestValues = {
  ...EMPTY_CLIENT,
  productId: '',
  requestedAmount: '',
  requestedTerm: '',
  purpose: '',
  occupation: '',
  monthlyIncome: '',
};

export const LABELS: Record<RequestField, string> = {
  productId: 'Tipo de préstamo y tasa anual',
  requestedAmount: 'Monto que solicita',
  requestedTerm: 'Plazo en meses',
  purpose: '¿Para qué usará el dinero?',
  firstName: 'Nombre',
  lastName: 'Apellido',
  documentType: 'Tipo de documento',
  documentNumber: 'Número de documento',
  birthDate: 'Fecha de nacimiento',
  nit: 'NIT (opcional)',
  phone: 'Teléfono',
  email: 'Correo electrónico',
  address: 'Dirección',
  occupation: 'Ocupación',
  monthlyIncome: 'Ingreso mensual',
};

export const REVIEW_STEP = 3;

/** Campos de cada paso, en el orden en que aparecen. */
export const STEPS: { name: string; fields: RequestField[] }[] = [
  { name: 'El préstamo', fields: ['productId', 'requestedAmount', 'requestedTerm', 'purpose'] },
  { name: 'Sus datos', fields: ['firstName', 'lastName', 'documentType', 'documentNumber', 'birthDate', 'nit'] },
  { name: 'Contacto e ingresos', fields: ['phone', 'email', 'address', 'occupation', 'monthlyIncome'] },
  { name: 'Revisión', fields: [] },
];

export const findProduct = (products: Product[], productId: string) =>
  products.find(({ id }) => String(id) === productId);

type Rules = ReturnType<typeof rules>;

/** Reglas de cada campo. Las del monto y el plazo dependen del préstamo elegido. */
export function requestRules(products: Product[], values: () => RequestValues): Record<RequestField, Rules> {
  const chosen = () => findProduct(products, values().productId);
  return {
    productId: rules((value) => findProduct(products, value) !== undefined || 'Elija un préstamo'),
    requestedAmount: rules((value) => {
      const product = chosen();
      const amount = parseAmount(value);
      if (!product) return validateAmount(value);
      return (
        (amount !== null && amount >= product.minAmount && amount <= product.maxAmount) ||
        `Escriba un monto de ${formatRange(product.minAmount, product.maxAmount)}`
      );
    }),
    requestedTerm: rules((value) => {
      const product = chosen();
      return product ? termWithin(product)(value) : required(value);
    }),
    purpose: rules((value) => value.trim() !== '' || 'Escriba para qué usará el dinero', maxLength(250)),
    firstName: nameRules,
    lastName: nameRules,
    documentType: rules(),
    documentNumber: documentRules(() => values().documentType),
    birthDate: birthDateRulesFor('Debe ser mayor de 18 años'),
    nit: nitRules,
    phone: phoneRules,
    email: emailRules,
    address: addressRules,
    occupation: nameRules,
    monthlyIncome: rules(validateAmount),
  };
}

/** Campos que no cumplen las reglas, con su mensaje. */
export function invalidFields(products: Product[], values: RequestValues): { name: RequestField; message: string }[] {
  const all = requestRules(products, () => values);
  return STEPS.flatMap(({ fields }) => fields).flatMap((name) => {
    const result = all[name].validate(values[name]);
    return result === true ? [] : [{ name, message: result }];
  });
}

export const stepOf = (name: RequestField) => STEPS.findIndex(({ fields }) => fields.includes(name));

export function toRequestInput(values: RequestValues, privacyVersion: string): PublicApplicationInput {
  return {
    ...toClientInput(values),
    productId: Number(values.productId),
    requestedAmount: parseAmount(values.requestedAmount)!,
    requestedTerm: Number(values.requestedTerm),
    purpose: values.purpose.trim(),
    occupation: values.occupation.trim(),
    monthlyIncome: parseAmount(values.monthlyIncome)!,
    privacyVersion,
  };
}
