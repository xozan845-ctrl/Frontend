import {
  adaptHomeCommercialFromBackend,
  adaptHomeInventoryFromBackend,
  adaptHomeLogisticsFromBackend,
  adaptHomeOrdersFromBackend,
  adaptHomeTeamFromBackend,
  buildHomeFinanceData,
} from './company-home.adapter';

/** Contratos versionados de los endpoints que alimentan el Inicio (R-C-8). */
describe('company-home.contract', () => {
  it('debe normalizar el contrato de /analytics/empresa/inicio', () => {
    const data = adaptHomeCommercialFromBackend({
      data: {
        empresa_id: '11111111-1111-1111-1111-111111111111',
        actualizado_en: '2026-12-29T10:00:00Z',
        comercial: {
          totales: {
            ordenes: 2,
            clientes_unicos: 2,
            ventas_cents: 230000,
            comisiones_cents: 27600,
            margen_estimado_cents: 202400,
            ticket_promedio_cents: 115000,
          },
          evolucion: [{ periodo: '2026-12', ordenes: 2, ventas_cents: 230000 }],
          negocios: [
            {
              negocio_id: '22222222-2222-2222-2222-222222222222',
              negocio_nombre: 'Tienda Demo',
              ordenes: 2,
              clientes_unicos: 2,
              ventas_cents: 230000,
              margen_estimado_cents: 202400,
            },
          ],
        },
        clientes: {
          retencion: { cohortes: 1, clientes: 2, retencion_mes_1_pct: 50 },
          cohortes: [
            {
              periodo: '2026-12',
              clientes: 2,
              meses: [{ indice: 1, retencion_pct: 50 }],
            },
          ],
        },
      },
    });
    expect(data.totals.uniqueClients).toBe(2);
    expect(data.totals.sales).toBe(2300);
    expect(data.businesses).toHaveLength(1);
    expect(data.retention.firstMonthPct).toBe(50);
  });

  it('debe normalizar el contrato de /orders/empresa/resumen?formato=inicio', () => {
    const data = adaptHomeOrdersFromBackend({
      data: {
        actualizado_en: '2026-12-29T10:00:00Z',
        totales: {
          pedidos: 1,
          pedidos_cobrados: 1,
          pedidos_por_confirmar: 0,
          pedidos_cancelados: 0,
          pedidos_devueltos: 0,
          ventas_cobradas_cents: 230000,
          ventas_creadas_cents: 230000,
          ticket_promedio_cents: 230000,
          clientes_unicos: 1,
        },
        por_estado: [{ estado: 'pagada', ordenes: 1, total_cents: 230000 }],
        serie_diaria: [{ fecha: '2026-12-20', ordenes: 1, ventas_cents: 230000, por_confirmar: 0 }],
      },
    });
    expect(data.totals.collectedSales).toBe(2300);
    expect(data.byStatus[0].status).toBe('pagada');
    expect(data.daily).toHaveLength(1);
  });

  it('debe tolerar respuestas envueltas de inventario, envíos y equipo', () => {
    expect(adaptHomeInventoryFromBackend({ data: [] }).totalSkus).toBe(0);
    expect(adaptHomeLogisticsFromBackend({ data: [] }).total).toBe(0);
    expect(adaptHomeTeamFromBackend({ data: [] }, { data: [] }).stores).toBe(0);
    expect(
      buildHomeFinanceData({
        movements: [],
        accounts: [],
        expenses: [],
        purchases: [],
        payables: [],
      }).cashAvailable,
    ).toBe(0);
  });
});
