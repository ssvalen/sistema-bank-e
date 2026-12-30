import type { Product } from '../api/types';
import { parseAmount } from '../shared/amount';
import { formatRange } from '../shared/format';
import { integerBetween } from '../shared/forms';

export const amountWithin = (min: number, max: number) => (text: string) => {
  const value = parseAmount(text);
  return (
    (value !== null && value >= min && value <= max) ||
    `El monto debe estar entre ${formatRange(min, max).replace(' a ', ' y ')}`
  );
};

export const termWithin = ({ minTerm, maxTerm }: Pick<Product, 'minTerm' | 'maxTerm'>) =>
  integerBetween(minTerm, maxTerm);
