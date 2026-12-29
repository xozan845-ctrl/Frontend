import { adaptResumenLogisticaFromBackend } from './reporte.adapter';
import { RESUMEN_LOGISTICA_FIXTURE } from '../fixtures/reporte.fixture';

describe('reporte.adapter', () => {
  it('debe normalizar el resumen de logística', () => {
    expect(adaptResumenLogisticaFromBackend(RESUMEN_LOGISTICA_FIXTURE)).toEqual({
      totalShipments: 12,
      enPreparacion: 2,
      enviada: 3,
      entregada: 6,
      cancelada: 1,
      montoTotal: 12500.5,
      montoEntregado: 6800,
    });
  });

  it('debe tolerar nulos, strings y entradas inválidas', () => {
    expect(
      adaptResumenLogisticaFromBackend({
        total_envios: '5',
        en_preparacion: null,
        monto_total: '10,50',
      }),
    ).toMatchObject({ totalShipments: 5, enPreparacion: 0, montoTotal: 10.5 });
    expect(adaptResumenLogisticaFromBackend(null)).toBeNull();
    expect(adaptResumenLogisticaFromBackend([])).toBeNull();
  });
});
