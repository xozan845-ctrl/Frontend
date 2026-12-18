import { describe, expect, it } from 'vitest';
import { minimumResalePrice } from './resale-pricing';

describe('minimumResalePrice', () => {
  it('sugiere un 15 % de recargo y redondea a centavos', () => {
    expect(minimumResalePrice(100)).toBe(115);
    expect(minimumResalePrice('0.05')).toBe(0.06);
    expect(minimumResalePrice('0.01')).toBe(0.02);
  });

  it('devuelve cero para precios inválidos o negativos', () => {
    expect(minimumResalePrice('invalid')).toBe(0);
    expect(minimumResalePrice(-1)).toBe(0);
  });
});
