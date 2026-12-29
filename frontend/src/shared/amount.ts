// Con 13 enteros y 2 decimales, un número de JavaScript conserva el importe exacto.
const AMOUNT = /^(\d{1,13}|\d{1,3}(,\d{3}){1,4})(\.\d{1,2})?$/;

/** Devuelve `null` si el texto no es un importe con dos decimales como máximo. */
export function parseAmount(text: string): number | null {
  const value = text.trim();
  return AMOUNT.test(value) ? Number(value.replaceAll(',', '')) : null;
}

export function validateAmount(text: string): string | true {
  if (!text.trim()) return 'Este campo es obligatorio';
  const value = parseAmount(text);
  if (value === null) return 'Escriba un importe como 1500.00, con dos decimales como máximo';
  return value > 0 || 'El importe debe ser mayor que cero';
}

export function toAmountText(value: number): string {
  return value.toFixed(2);
}
