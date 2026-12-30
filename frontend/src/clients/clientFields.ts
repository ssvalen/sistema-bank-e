import type { ClientInput, DocumentType } from '../api/types';
import { today } from '../shared/format';
import { maxLength, required, rules } from '../shared/forms';

export interface ClientFormValues {
  documentType: DocumentType;
  documentNumber: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  address: string;
  email: string;
  phone: string;
  nit: string;
}

export const EMPTY_CLIENT: ClientFormValues = {
  documentType: 'DPI',
  documentNumber: '',
  firstName: '',
  lastName: '',
  birthDate: '',
  address: '',
  email: '',
  phone: '',
  nit: '',
};

export function toFormValues(client: ClientInput): ClientFormValues {
  return {
    documentType: client.documentType,
    documentNumber: client.documentNumber,
    firstName: client.firstName,
    lastName: client.lastName,
    birthDate: client.birthDate,
    address: client.address,
    email: client.email,
    phone: client.phone,
    nit: client.nit ?? '',
  };
}

export function toClientInput(values: ClientFormValues): ClientInput {
  const nit = values.nit.trim();
  return {
    documentType: values.documentType,
    documentNumber: values.documentNumber.trim(),
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    birthDate: values.birthDate,
    address: values.address.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    ...(nit ? { nit } : {}),
  };
}

/** Última fecha de nacimiento de una persona que hoy ya cumplió 18 años. */
export function latestBirthDate(): string {
  const [year, ...rest] = today().split('-');
  return [Number(year) - 18, ...rest].join('-');
}

function validateDocument(value: string, type: DocumentType): string | true {
  const number = value.trim();
  if (type === 'DPI') return /^\d{13}$/.test(number) || 'El DPI debe tener 13 dígitos, sin espacios';
  return /^[A-Za-z0-9]{6,20}$/.test(number) || 'El pasaporte debe tener de 6 a 20 letras o números';
}

export const documentRules = (type: () => DocumentType) =>
  rules(required, (value) => validateDocument(value, type()));

export const nameRules = rules(required, maxLength(100));
export const addressRules = rules(required, maxLength(250));
export const nitRules = rules(maxLength(15));

export const birthDateRulesFor = (tooYoung: string) =>
  rules(
    required,
    (value) => value !== 'invalid' || 'Escriba una fecha válida, como 31/12/1990',
    (value) => value <= latestBirthDate() || tooYoung,
    (value) => value >= '1900-01-01' || 'Revise el año de nacimiento',
  );
export const birthDateRules = birthDateRulesFor('El cliente debe ser mayor de 18 años');

export const emailRules = rules(
  required,
  maxLength(254),
  (value) => !/[\u0080-\uffff]/.test(value.trim()) || 'El correo no admite tildes, ñ ni otros caracteres especiales',
  (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) || 'Escriba un correo como nombre@ejemplo.com',
);

export const phoneRules = rules(
  required,
  (value) => /^\+?[0-9]{8,15}$/.test(value.trim()) || 'Escriba de 8 a 15 dígitos, sin espacios ni guiones',
);
