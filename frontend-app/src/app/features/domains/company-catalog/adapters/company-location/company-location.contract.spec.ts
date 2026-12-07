import { adaptLocationStockFromBackend } from './company-location.adapter';

describe('company-location.contract', () => {
  it('debe normalizar ubicaciones y stock del contrato de inventory-service', () => {
    expect(
      adaptLocationStockFromBackend({
        ubicacion_id: 'loc-1',
        ubicacion_codigo: 'BOD-01',
        ubicacion_nombre: 'Bodega',
        item_id: 'p-1',
        sku: 'SKU-1',
        nombre: 'Producto',
        stock: 5,
        stock_total: 20,
      }),
    ).toMatchObject({ locationId: 'loc-1', stock: 5, totalStock: 20 });
  });
});
