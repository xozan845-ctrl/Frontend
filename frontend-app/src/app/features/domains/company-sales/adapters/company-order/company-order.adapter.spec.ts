import {
  adaptCompanyOrderFromBackend,
  adaptCompanyOrdersFromBackend,
} from './company-order.adapter';

const ORDERS_FIXTURE = [
  {
    id: 'o-1',
    estado: 'pagada',
    total_cents: 230000,
    comision_cents: 27600,
    moneda: 'C$',
    tienda_id: 'tienda-1',
    comprador_id: 'comprador-1',
    metodo_pago: 'tarjeta',
    creado_en: '2026-10-22T15:00:00.000Z',
    items: [
      {
        oferta_id: 'of-1',
        sku: 'SKU-1',
        producto_nombre: 'Teclado',
        cantidad: 2,
        precio_unitario_cents: 115000,
        tienda_id: 'tienda-1',
      },
    ],
  },
];

describe('company-order.adapter', () => {
  it('debe normalizar las órdenes de la empresa', () => {
    const orders = adaptCompanyOrdersFromBackend(ORDERS_FIXTURE);

    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      id: 'o-1',
      status: 'pagada',
      total: 2300,
      storeId: 'tienda-1',
      paymentMethod: 'tarjeta',
    });
    expect(orders[0].items?.[0]).toMatchObject({ name: 'Teclado', quantity: 2 });
  });

  it('debe normalizar una orden creada', () => {
    const order = adaptCompanyOrderFromBackend({ data: ORDERS_FIXTURE[0] });

    expect(order).toMatchObject({ id: 'o-1', total: 2300 });
    expect(order?.items?.[0]).toMatchObject({ name: 'Teclado' });
  });

  it('debe usar parte_id y fecha_venta para el historial de la empresa', () => {
    const order = adaptCompanyOrderFromBackend({
      data: {
        ...ORDERS_FIXTURE[0],
        parte_id: '33333333-3333-4333-8333-333333333333',
        fecha_venta: '2026-10-20',
        notas: 'Entrega en tienda',
      },
    });

    expect(order).toMatchObject({
      buyerId: '33333333-3333-4333-8333-333333333333',
      createdAt: '2026-10-20T12:00:00',
    });
  });

  it('debe omitir buyerId cuando la venta no tiene parte asociada', () => {
    const order = adaptCompanyOrderFromBackend({ data: ORDERS_FIXTURE[0] });

    expect(order?.buyerId).toBeUndefined();
  });

  it('debe tolerar envelopes y listas vacías', () => {
    expect(adaptCompanyOrdersFromBackend({ data: ORDERS_FIXTURE })).toHaveLength(1);
    expect(adaptCompanyOrdersFromBackend(null)).toEqual([]);
  });
});
