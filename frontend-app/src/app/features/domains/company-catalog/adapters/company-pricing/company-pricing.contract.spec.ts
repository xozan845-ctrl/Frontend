import { adaptPriceItemFromBackend, adaptPriceListFromBackend } from './company-pricing.adapter';

describe('company-pricing.contract', () => {
  it('debe normalizar la lista envuelta en data con el contrato de pricing-service', () => {
    const list = adaptPriceListFromBackend({
      data: {
        id: 'l-1',
        empresa_id: 'e-1',
        codigo: 'mayorista',
        nombre: 'Mayorista',
        descripcion: '',
        moneda: 'NIO',
        segmento_codigo: 'mayorista',
        predeterminada: true,
        activo: true,
        creado_en: '2026-01-01T00:00:00.000Z',
        actualizado_en: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(list?.code).toBe('mayorista');
    expect(list?.companyId).toBe('e-1');
  });

  it('debe conservar precio_cents del contrato sin mezclar unidades', () => {
    const price = adaptPriceItemFromBackend({
      data: {
        id: 'pr-1',
        empresa_id: 'e-1',
        lista_id: 'l-1',
        item_id: 'item-1',
        desde_cantidad: 1,
        hasta_cantidad: null,
        precio_cents: 150000,
        creado_en: '2026-01-01T00:00:00.000Z',
        actualizado_en: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(price?.priceCents).toBe(150000);
    expect(price?.toQuantity).toBeNull();
  });
});
