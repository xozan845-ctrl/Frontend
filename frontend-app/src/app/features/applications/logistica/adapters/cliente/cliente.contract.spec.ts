import { adaptClientesFromBackend } from './cliente.adapter';
import { CLIENTES_FIXTURE } from '../fixtures/cliente.fixture';

describe('cliente.contract', () => {
  it('normaliza los clientes del gateway', () => {
    const [cliente] = adaptClientesFromBackend({ data: CLIENTES_FIXTURE });
    expect(cliente).toMatchObject({
      id: 'cliente-1',
      name: 'Farmacia Central',
      type: 'mayorista',
      phone: '+505 8888 1111',
    });
  });
});
