import {
  adaptBusinessAnalyticsFromBackend,
  adaptBusinessReportsFromBackend,
  adaptRetentionFromBackend,
  adaptSettlementsFromBackend,
} from './company-analytics.adapter';

describe('company-analytics.adapter', () => {
  it('normaliza la analítica de negocio', () => {
    const analytics = adaptBusinessAnalyticsFromBackend({
      totales: {
        ordenes: 2,
        clientes_unicos: 2,
        ventas_cents: 230000,
        comisiones_cents: 27600,
        margen_estimado_cents: 202400,
        ticket_promedio_cents: 115000,
      },
      negocios: [
        {
          negocio_id: 'n-1',
          negocio_nombre: 'Tienda',
          ordenes: 2,
          clientes_unicos: 2,
          ventas_cents: 230000,
          comisiones_cents: 27600,
          margen_estimado_cents: 202400,
          ticket_promedio_cents: 115000,
        },
      ],
      evolucion: [{ periodo: '2026-12', ordenes: 2, ventas_cents: 230000 }],
    });

    expect(analytics.totals.sales).toBe(2300);
    expect(analytics.businesses[0]).toMatchObject({ name: 'Tienda', sales: 2300 });
    expect(analytics.evolution[0]).toMatchObject({ period: '2026-12', sales: 2300 });
  });

  it('tolera respuestas inválidas y normaliza liquidaciones/reportes', () => {
    expect(adaptBusinessAnalyticsFromBackend(null).businesses).toEqual([]);
    expect(adaptRetentionFromBackend(null)).toEqual({ firstMonth: 0, cohorts: 0 });
    expect(
      adaptSettlementsFromBackend([
        { id: 'l-1', negocio_id: 'n-1', monto_cents: 27600, estado: 'pendiente' },
      ]),
    ).toHaveLength(1);
    expect(
      adaptBusinessReportsFromBackend([
        { negocio_id: 'n-1', negocio_nombre: 'Tienda', ventas_cents: 230000 },
      ]),
    ).toHaveLength(1);
    expect(adaptSettlementsFromBackend('no-array')).toEqual([]);
    expect(
      adaptBusinessAnalyticsFromBackend({ totales: null, negocios: 'x', evolucion: 'x' }),
    ).toMatchObject({
      totals: { orders: 0 },
      businesses: [],
      evolution: [],
    });
    expect(adaptSettlementsFromBackend([null, { id: 'l-2' }])).toHaveLength(1);
    expect(adaptBusinessReportsFromBackend([null, { negocio_id: 'n-1' }])).toHaveLength(1);
  });
});
