import { adaptSerialUnitFromBackend } from './company-serial.adapter';

describe('company-serial.contract', () => {
  it('debe normalizar ItemSerieResponseDto con envelope data', () => {
    const unit = adaptSerialUnitFromBackend({
      data: {
        id: 'u-1',
        empresa_id: 'e-1',
        item_id: 'p-1',
        ubicacion_id: null,
        serial: 'SN-1',
        imei: '',
        estado: 'disponible',
        metadata: {},
        creado_en: '2026-01-01T00:00:00.000Z',
        actualizado_en: '2026-01-01T00:00:00.000Z',
      },
      meta: { requestId: 'r-1' },
    });

    expect(unit?.serial).toBe('SN-1');
    expect(unit?.locationId).toBeNull();
  });
});
