import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError, errorMessage } from '../api/errors';

type Rule = (value: string) => string | true;

export const required: Rule = (value) => value.trim() !== '' || 'Este campo es obligatorio';

export const maxLength =
  (max: number): Rule =>
  (value) =>
    value.trim().length <= max || `Escriba ${max} caracteres como máximo`;

export const integerBetween =
  (min: number, max: number): Rule =>
  (value) =>
    (/^\d{1,4}$/.test(value.trim()) && Number(value) >= min && Number(value) <= max) ||
    `Escriba un número entero de ${min} a ${max}`;

export function rules(...list: Rule[]) {
  return {
    validate: (value: string) => {
      for (const rule of list) {
        const result = rule(value);
        if (result !== true) return result;
      }
      return true;
    },
  };
}

/**
 * Coloca los errores del servidor junto a su campo.
 * Devuelve el mensaje general cuando algo no corresponde a un campo del formulario.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: Partial<Record<string, Path<T>>>,
): string | null {
  let placed = 0;
  const reported = error instanceof ApiError ? error.fieldErrors : [];
  for (const { field, message } of reported) {
    const target = field && Object.hasOwn(fields, field) ? fields[field] : undefined;
    if (!target) continue;
    setError(target, { type: 'server', message: message || 'Valor no válido' }, { shouldFocus: placed === 0 });
    placed += 1;
  }
  return placed > 0 && placed === reported.length ? null : errorMessage(error);
}
