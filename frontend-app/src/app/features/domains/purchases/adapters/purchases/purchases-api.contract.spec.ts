import { adaptPurchaseFromBackend, adaptSupplierFromBackend } from './purchases-api.adapter';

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

  it('debe normalizar el Registro plano de /comercio/compras', () => {
    const purchase = adaptPurchaseFromBackend({
      id: 'purchase-1',
      number: 'C-0001',
      date: '2026-01-15',
      supplierId: 'sup-1',
      supplierName: 'Distribuidora',
      paymentMethod: 'efectivo',
      status: 'recibida',
      origin: 'productos',
      costType: 'inventario',
      lines: [
        {
          id: 'line-1',
          productId: 'p-1',
          name: 'Taladro',
          sku: 'TAL-1',
          quantity: 1,
          unitCostCents: 10000,
          salePriceCents: null,
        },
      ],
      retentionCents: 0,
      notes: '',
      userName: 'Karla',
      createdAt: '2026-01-15T12:00:00.000Z',
    });

    expect(purchase?.id).toBe('purchase-1');
    expect(purchase?.lines[0].unitCost).toBe(100);
  });
});
