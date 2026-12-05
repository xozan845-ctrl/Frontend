import {
  adaptCouponFromBackend,
  adaptCouponsFromBackend,
  buildCouponView,
  couponToPayload,
} from './company-coupon.adapter';
import type { CompanyCouponFormValue } from '../../models/company-coupon.model';

const FORM: CompanyCouponFormValue = {
  code: ' verano-25 ',
  name: ' Verano ',
  type: 'porcentaje',
  value: '10',
  minPurchase: '500.00',
  maxDiscount: '',
  maxUses: 100,
  from: '2026-12-01',
  to: '2026-12-31',
  active: true,
};

describe('company-coupon.adapter', () => {
  it('normaliza un cupón envuelto en data', () => {
    const coupon = adaptCouponFromBackend({
      data: {
        id: 'c-1',
        empresa_id: 'e-1',
        codigo: 'VERANO-25',
        nombre: 'Verano',
        tipo: 'porcentaje',
        valor: 10,
        minimo_compra_cents: 50000,
        maximo_descuento_cents: null,
        usos_maximos: 100,
        usos_actuales: 3,
        fecha_desde: '2026-12-01',
        fecha_hasta: '2026-12-31',
        activo: true,
        creado_en: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(coupon).toMatchObject({
      id: 'c-1',
      code: 'VERANO-25',
      type: 'porcentaje',
      value: 10,
      minPurchaseCents: 50000,
      maxDiscountCents: null,
      maxUses: 100,
      currentUses: 3,
      active: true,
    });
  });

  it('tolera camelCase y descarta cupones sin id o código', () => {
    expect(
      adaptCouponFromBackend({
        id: 'c-2',
        companyId: 'e-1',
        code: 'FIJO-10',
        name: 'Fijo',
        type: 'monto_fijo',
        value: 1000,
        active: false,
      }),
    ).toMatchObject({ code: 'FIJO-10', type: 'monto_fijo', active: false });
    expect(adaptCouponFromBackend({ id: 'c-3' })).toBeNull();
    expect(adaptCouponsFromBackend({ data: [null, { id: 'c-4' }] })).toEqual([]);
  });

  it('construye el payload con valor según el tipo', () => {
    expect(couponToPayload(FORM)).toMatchObject({
      codigo: 'VERANO-25',
      nombre: 'Verano',
      tipo: 'porcentaje',
      valor: 10,
      minimo_compra_cents: 50000,
      maximo_descuento_cents: null,
      usos_maximos: 100,
    });
    expect(couponToPayload({ ...FORM, type: 'monto_fijo', value: '25.50' })).toMatchObject({
      valor: 2550,
    });
  });

  it('deriva la fila con etiquetas legibles', () => {
    const view = buildCouponView({
      id: 'c-1',
      companyId: 'e-1',
      code: 'VERANO-25',
      name: 'Verano',
      type: 'monto_fijo',
      value: 2550,
      minPurchaseCents: 50000,
      maxDiscountCents: null,
      maxUses: null,
      currentUses: 3,
      from: '2026-12-01',
      to: '2026-12-31',
      active: true,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });

    expect(view.typeLabel).toBe('Monto fijo');
    expect(view.valueLabel).toBe('25.50');
    expect(view.usesLabel).toBe('3 usos');
  });
});
