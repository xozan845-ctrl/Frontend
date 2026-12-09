import { adaptBusinessAnalyticsFromBackend } from './company-analytics.adapter';

describe('company-analytics.contract', () => {
  it('debe normalizar el resumen real de /analytics/negocios', () => {
    const analytics = adaptBusinessAnalyticsFromBackend({
      totales: { ordenes: 1, ventas_cents: 100000, comisiones_cents: 10000 },
      negocios: [],
      evolucion: [],
    });

    expect(analytics.totals.orders).toBe(1);
    expect(analytics.totals.sales).toBe(1000);
  });
});
