import type { Product } from '../api/types';
import { parseAmount } from '../shared/amount';
import { formatMoney } from '../shared/format';
import { integerBetween } from '../shared/forms';

export const amountWithin = (min: number, max: number) => (text: string) => {
  const value = parseAmount(text);
  return (
    (value !== null && value >= min && value <= max) ||
    `El monto debe estar entre ${formatMoney(min)} y ${formatMoney(max)}`
  );
};

export const termWithin = ({ minTerm, maxTerm }: Product) => integerBetween(minTerm, maxTerm);
