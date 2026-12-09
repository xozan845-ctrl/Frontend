import {
  adaptSupplierFromBackend,
  adaptSuppliersFromBackend,
  supplierToPayload,
} from './purchases-api.adapter';

describe('purchases-api.adapter', () => {
  it('normaliza un proveedor del Registro de comercio', () => {
    const supplier = adaptSupplierFromBackend({
      id: 'sup-1',
      name: 'Distribuidora',
      ruc: 'J0310000001',
      phone: '8888-8888',
      email: 'ventas@distribuidora.com',
      address: 'Managua',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    expect(supplier).toMatchObject({
      id: 'sup-1',
      name: 'Distribuidora',
      ruc: 'J0310000001',
      email: 'ventas@distribuidora.com',
    });
  });

  it('descarta proveedores inválidos y tolera listas', () => {
    expect(adaptSupplierFromBackend({ id: 'sup-1' })).toBeNull();
    expect(adaptSuppliersFromBackend([null, { id: 'sup-2' }])).toEqual([]);
    expect(adaptSuppliersFromBackend('no-array')).toEqual([]);
  });

  it('construye el payload con campos opcionales vacíos', () => {
    expect(supplierToPayload({ name: ' Proveedor ' })).toEqual({
      name: 'Proveedor',
      ruc: '',
      phone: '',
      email: '',
      address: '',
    });
  });
});
