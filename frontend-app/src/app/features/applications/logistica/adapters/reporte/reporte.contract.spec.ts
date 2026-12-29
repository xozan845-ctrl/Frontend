import { adaptResumenLogisticaFromBackend } from './reporte.adapter';
import { RESUMEN_LOGISTICA_FIXTURE } from '../fixtures/reporte.fixture';

describe('reporte.contract', () => {
  it('normaliza el resumen real del backend', () => {
    expect(adaptResumenLogisticaFromBackend({ ...RESUMEN_LOGISTICA_FIXTURE })).toMatchObject({
      totalShipments: 12,
      entregada: 6,
      montoTotal: 12500.5,
    });
  });
});
