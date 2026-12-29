import { adaptPedidoFromBackend, adaptPedidosFromBackend } from './pedido.adapter';
import { PEDIDOS_FIXTURE } from '../fixtures/pedido.fixture';

describe('pedido.adapter', () => {
  it('debe normalizar un pedido con coordenadas y ruta', () => {
    expect(adaptPedidoFromBackend(PEDIDOS_FIXTURE[0])).toEqual({
      id: 'pedido-1',
      cliente: 'Farmacia Central',
      address: 'Calle 1 #100',
      lat: 12.136,
      lng: -86.251,
      status: 'en_camino',
      routeId: 'ruta-1',
      notes: 'Entregar antes de mediodía',
      createdAt: '2026-10-23T09:00:00.000Z',
      updatedAt: '2026-10-23T10:00:00.000Z',
    });
  });

  it('debe tolerar camelCase, nulos y envelopes', () => {
    expect(
      adaptPedidoFromBackend({
        id: 'pedido-3',
        cliente: 'Cliente',
        direccionEntrega: 'Calle 3',
        lat: '12.5',
        lng: null,
        estado: 'pendiente',
        rutaId: 'ruta-2',
      }),
    ).toMatchObject({
      id: 'pedido-3',
      address: 'Calle 3',
      lat: 12.5,
      lng: null,
      routeId: 'ruta-2',
    });
    expect(adaptPedidosFromBackend({ data: PEDIDOS_FIXTURE })).toHaveLength(2);
    expect(adaptPedidosFromBackend([{ id: null }])).toEqual([]);
    expect(adaptPedidosFromBackend(null)).toEqual([]);
  });
});
