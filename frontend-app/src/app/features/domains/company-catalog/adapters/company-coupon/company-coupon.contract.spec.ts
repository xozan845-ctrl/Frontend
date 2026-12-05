import { adaptCouponFromBackend } from './company-coupon.adapter';

describe('company-coupon.contract', () => {
  it('debe normalizar CuponResponseDto con datos y meta', () => {
    const coupon = adaptCouponFromBackend({
      data: {
        id: 'c-1',
        empresa_id: 'e-1',
        codigo: 'VERANO-25',
        nombre: 'Verano',
        tipo: 'porcentaje',
        valor: 10,
        minimo_compra_cents: 0,
        maximo_descuento_cents: null,
        usos_maximos: null,
        usos_actuales: 0,
        fecha_desde: '2026-12-01',
        fecha_hasta: '2026-12-31',
        activo: true,
        creado_en: '2026-01-01T00:00:00.000Z',
        actualizado_en: '2026-01-01T00:00:00.000Z',
      },
      meta: { requestId: 'r-1' },
    });

    expect(coupon?.code).toBe('VERANO-25');
    expect(coupon?.type).toBe('porcentaje');
    expect(coupon?.maxUses).toBeNull();
  });
});
