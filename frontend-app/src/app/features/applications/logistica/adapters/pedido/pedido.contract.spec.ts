import { adaptPedidosFromBackend } from './pedido.adapter';
import { PEDIDOS_FIXTURE } from '../fixtures/pedido.fixture';

describe('pedido.contract', () => {
  it('normaliza los pedidos del gateway', () => {
    const [pedido] = adaptPedidosFromBackend({ data: PEDIDOS_FIXTURE });
    expect(pedido).toMatchObject({
      id: 'pedido-1',
      cliente: 'Farmacia Central',
      status: 'en_camino',
      routeId: 'ruta-1',
    });
  });
});
