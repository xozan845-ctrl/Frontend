import {
  adaptDocumentSettingsFromBackend,
  adaptOrderFromBackend,
  adaptOrdersFromBackend,
  adaptPurchaseFromBackend,
  adaptPurchasesFromBackend,
  adaptSupplierFromBackend,
  adaptSuppliersFromBackend,
  directPurchaseToPayload,
  documentSettingsToPayload,
  newProductPurchaseToPayload,
  orderToPayload,
  purchaseToPayload,
  supplierToPayload,
} from './purchases-api.adapter';
import type { PurchaseOrder, PurchaseRecord } from '../../models/purchase.model';
import { DEFAULT_PURCHASE_DOCUMENT_SETTINGS } from '../../constants/purchases.constants';

const BACKEND_PURCHASE = {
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
      quantity: 2,
      unitCostCents: 10000,
      salePriceCents: 15000,
    },
  ],
  retentionCents: 1000,
  notes: 'Compra de prueba',
  userName: 'Karla',
  createdAt: '2026-01-15T12:00:00.000Z',
  updatedAt: '2026-01-15T12:00:00.000Z',
};

const BACKEND_ORDER = {
  id: 'order-1',
  number: 'OC-0001',
  date: '2026-01-15',
  supplierId: 'sup-1',
  supplierName: 'Distribuidora',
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
  status: 'pendiente',
  notes: '',
  createdAt: '2026-01-15T12:00:00.000Z',
};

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

  it('construye el payload de proveedor con campos opcionales vacíos', () => {
    expect(supplierToPayload({ name: ' Proveedor ' })).toEqual({
      name: 'Proveedor',
      ruc: '',
      phone: '',
      email: '',
      address: '',
    });
  });

  it('normaliza una compra con montos en centavos', () => {
    const purchase = adaptPurchaseFromBackend(BACKEND_PURCHASE);

    expect(purchase).toMatchObject({
      id: 'purchase-1',
      number: 'C-0001',
      date: '2026-01-15',
      supplierName: 'Distribuidora',
      subtotal: 200,
      retention: 10,
      total: 200,
      userName: 'Karla',
    });
    expect(purchase?.lines[0]).toMatchObject({
      unitCost: 100,
      salePrice: 150,
    });
  });

  it('descarta compras inválidas y tolera listas', () => {
    expect(adaptPurchaseFromBackend({ ...BACKEND_PURCHASE, lines: [] })).toBeNull();
    expect(adaptPurchaseFromBackend({ ...BACKEND_PURCHASE, id: '' })).toBeNull();
    expect(adaptPurchasesFromBackend([null, BACKEND_PURCHASE])).toHaveLength(1);
    expect(adaptPurchasesFromBackend('no-array')).toEqual([]);
  });

  it('normaliza órdenes de compra', () => {
    const order = adaptOrderFromBackend(BACKEND_ORDER);

    expect(order).toMatchObject({
      id: 'order-1',
      number: 'OC-0001',
      total: 100,
      status: 'pendiente',
    });
    expect(adaptOrderFromBackend({ ...BACKEND_ORDER, date: '' })).toBeNull();
    expect(adaptOrdersFromBackend([null, BACKEND_ORDER])).toHaveLength(1);
    expect(adaptOrdersFromBackend('no-array')).toEqual([]);
  });

  it('normaliza la configuración de documentos', () => {
    expect(
      adaptDocumentSettingsFromBackend({
        logoSize: 'grande',
        headerColor: '#abcdef',
        matchTableColor: false,
        footerMessage: 'Gracias',
        showRuc: false,
        showAddress: true,
        showPhone: true,
      }),
    ).toEqual({
      logoSize: 'grande',
      headerColor: '#ABCDEF',
      matchTableColor: false,
      footerMessage: 'Gracias',
      showRuc: false,
      showAddress: true,
      showPhone: true,
    });
    expect(adaptDocumentSettingsFromBackend(null)).toEqual(DEFAULT_PURCHASE_DOCUMENT_SETTINGS);
  });

  it('construye payloads de compra, directa, producto nuevo y orden', () => {
    const purchase = adaptPurchaseFromBackend(BACKEND_PURCHASE) as PurchaseRecord;
    expect(purchaseToPayload(purchase)).toMatchObject({
      number: 'C-0001',
      supplierId: 'sup-1',
      retentionCents: 1000,
      lines: [
        {
          productId: 'p-1',
          unitCostCents: 10000,
          salePriceCents: 15000,
        },
      ],
    });

    expect(directPurchaseToPayload({ ...purchase, origin: 'directa' })).toMatchObject({
      concept: 'Taladro',
      amountCents: 20000,
      costType: 'inventario',
    });

    expect(newProductPurchaseToPayload(purchase)).toMatchObject({
      productName: 'Taladro',
      sku: 'TAL-1',
      unitCostCents: 10000,
      salePriceCents: 15000,
      quantity: 2,
    });

    const order = adaptOrderFromBackend(BACKEND_ORDER) as PurchaseOrder;
    expect(orderToPayload(order)).toMatchObject({
      number: 'OC-0001',
      lines: [{ unitCostCents: 10000, salePriceCents: null }],
    });
  });

  it('construye el payload de configuración de documentos', () => {
    expect(
      documentSettingsToPayload({
        logoSize: 'pequeno',
        headerColor: '#123456',
        matchTableColor: true,
        footerMessage: '',
        showRuc: true,
        showAddress: false,
        showPhone: true,
      }),
    ).toEqual({
      logoSize: 'pequeno',
      headerColor: '#123456',
      matchTableColor: true,
      footerMessage: '',
      showRuc: true,
      showAddress: false,
      showPhone: true,
    });
  });
});
