const PERCENT = /^\d{1,3}(\.\d{1,4})?$/;

/** Convierte un porcentaje escrito en la fracción que usa el servidor, con seis decimales. */
export function parsePercent(text: string): number | null {
  const value = text.trim();
  return PERCENT.test(value) ? Number((Number(value) / 100).toFixed(6)) : null;
}

export function toPercentText(fraction: number): string {
  return String(Number((fraction * 100).toFixed(4)));
}

export function validatePercent(text: string): string | true {
  if (!text.trim()) return 'Escriba la tasa anual';
  const value = parsePercent(text);
  return (
    (value !== null && value > 0 && value <= 1) ||
    'Escriba un porcentaje mayor que 0 y hasta 100, con cuatro decimales como máximo'
  );
}
