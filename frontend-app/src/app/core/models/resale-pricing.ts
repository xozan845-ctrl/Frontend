const RESALE_PRICE_BASIS_POINTS = 11_500;

export function minimumResalePrice(basePrice: number | string): number {
  const amount = typeof basePrice === 'number' ? basePrice : Number(basePrice);
  if (!Number.isFinite(amount) || amount < 0) return 0;

  const baseCents = Math.round(amount * 100);
  const minimumCents = Math.floor((baseCents * RESALE_PRICE_BASIS_POINTS + 9_999) / 10_000);
  return minimumCents / 100;
}
