const TIME_ZONE = 'America/Guatemala';

const amount = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});
const instant = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const isoDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function formatMoney(value: number): string {
  return `Q${amount.format(value)}`;
}

export function formatRate(fraction: number): string {
  return percent.format(fraction);
}

/** Fecha de negocio `aaaa-mm-dd`, que se reordena como texto para no aplicar zona horaria. */
export function formatDate(date: string): string {
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

export function formatInstant(value: string): string {
  return instant.format(new Date(value)).replace(', ', ' ');
}

/** Día en Guatemala de un instante, sin la hora. */
export function formatInstantDay(value: string): string {
  return formatDate(isoDay.format(new Date(value)));
}

/** Antigüedad en días de calendario de Guatemala, como "Hoy" o "Hace 3 días". */
export function formatAge(value: string): string {
  const days = Math.round((Date.parse(today()) - Date.parse(isoDay.format(new Date(value)))) / 86_400_000);
  if (days <= 0) return 'Hoy';
  return days === 1 ? 'Hace 1 día' : `Hace ${days} días`;
}

export function formatRange(min: number, max: number): string {
  return `${formatMoney(min)} a ${formatMoney(max)}`;
}

export function formatMonths(months: number): string {
  return months === 1 ? '1 mes' : `${months} meses`;
}

/** Fecha de hoy en Guatemala, como `aaaa-mm-dd`. */
export function today(): string {
  return isoDay.format(new Date());
}
