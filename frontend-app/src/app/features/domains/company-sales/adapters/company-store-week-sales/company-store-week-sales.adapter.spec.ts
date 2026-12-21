import { buildStoreWeekSales } from './company-store-week-sales.adapter';
import type { OrderResponse } from '@domains/orders/public-api';

const NOW = new Date(2026, 11, 19, 15, 30);

function order(overrides: Partial<OrderResponse>): OrderResponse {
  return {
    id: 'o-1',
    orderNumber: 'ORD-1',
    status: 'pagada',
    total: 100,
    createdAt: new Date(2026, 11, 19, 10).toISOString(),
    storeId: 'tienda-1',
    ...overrides,
  };
}

describe('buildStoreWeekSales', () => {
  it('debe devolver siete días terminando hoy cuando no hay órdenes', () => {
    const result = buildStoreWeekSales([], 'tienda-1', NOW);

    expect(result.days).toHaveLength(7);
    expect(result.days.at(-1)?.label).toBe('Sáb');
    expect(result.days.every((day) => day.amount === 0)).toBe(true);
    expect(result.total).toBe(0);
    expect(result.count).toBe(0);
    expect(result.orders).toBe(0);
    expect(result.averageTicket).toBe(0);
  });

  it('debe sumar por día solo las órdenes de la tienda indicada cuando hay varias tiendas', () => {
    const orders = [
      order({ id: 'a', total: 150 }),
      order({ id: 'b', total: 50, storeId: 'tienda-2' }),
    ];

    const result = buildStoreWeekSales(orders, 'tienda-1', NOW);

    expect(result.days.at(-1)?.amount).toBe(150);
    expect(result.total).toBe(150);
    expect(result.count).toBe(1);
    expect(result.orders).toBe(1);
    expect(result.averageTicket).toBe(150);
  });

  it('debe contar cada venta válida de la tienda cuando hay varias órdenes en la semana', () => {
    const orders = [
      order({ id: 'a', total: 120 }),
      order({ id: 'b', total: 80, createdAt: new Date(2026, 11, 17, 9).toISOString() }),
      order({ id: 'c', total: 300, createdAt: new Date(2026, 11, 13, 12).toISOString() }),
    ];

    const result = buildStoreWeekSales(orders, 'tienda-1', NOW);

    expect(result.count).toBe(3);
    expect(result.orders).toBe(3);
    expect(result.total).toBe(500);
    expect(result.averageTicket).toBe(166.67);
  });

  it('debe excluir las órdenes canceladas o devueltas de ventas pero contarlas como pedidos', () => {
    const orders = [
      order({ id: 'a', total: 80 }),
      order({ id: 'b', total: 500, status: 'cancelada' }),
      order({ id: 'c', total: 300, status: 'devuelta' }),
    ];

    const result = buildStoreWeekSales(orders, 'tienda-1', NOW);
    expect(result.total).toBe(80);
    expect(result.count).toBe(1);
    expect(result.orders).toBe(3);
    expect(result.averageTicket).toBe(80);
  });

  it('debe calcular ticket promedio cero cuando no hay ventas válidas', () => {
    const orders = [order({ id: 'a', total: 500, status: 'cancelada' })];

    const result = buildStoreWeekSales(orders, 'tienda-1', NOW);

    expect(result.total).toBe(0);
    expect(result.count).toBe(0);
    expect(result.orders).toBe(1);
    expect(result.averageTicket).toBe(0);
  });

  it('debe ignorar las órdenes fuera de la ventana de siete días cuando agrupa', () => {
    const orders = [
      order({ id: 'vieja', total: 999, createdAt: new Date(2026, 11, 11, 10).toISOString() }),
      order({ id: 'ayer', total: 40, createdAt: new Date(2026, 11, 18, 23).toISOString() }),
    ];

    const result = buildStoreWeekSales(orders, 'tienda-1', NOW);

    expect(result.total).toBe(40);
    expect(result.count).toBe(1);
    expect(result.orders).toBe(1);
    expect(result.averageTicket).toBe(40);
    expect(result.days.at(-2)?.amount).toBe(40);
  });

  it('debe omitir las órdenes con fecha inválida cuando agrupa', () => {
    const orders = [order({ createdAt: 'no-es-fecha', total: 75 })];

    const result = buildStoreWeekSales(orders, 'tienda-1', NOW);
    expect(result.total).toBe(0);
    expect(result.count).toBe(0);
    expect(result.orders).toBe(0);
    expect(result.averageTicket).toBe(0);
  });
});
