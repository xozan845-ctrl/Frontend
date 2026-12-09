import { adaptSupplierFromBackend } from './purchases-api.adapter';

describe('purchases-api.contract', () => {
  it('debe normalizar el Registro plano de /comercio/proveedores', () => {
    const supplier = adaptSupplierFromBackend({
      id: 'sup-1',
      name: 'Distribuidora',
      ruc: 'J0310000001',
      phone: '',
      email: '',
      address: '',
      createdAt: '2026-01-01T00:00:00.000Z',
    });

    expect(supplier?.id).toBe('sup-1');
    expect(supplier?.name).toBe('Distribuidora');
  });
});
