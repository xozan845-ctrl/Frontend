import { adaptClienteFromBackend, adaptClientesFromBackend } from './cliente.adapter';
import { CLIENTES_FIXTURE } from '../fixtures/cliente.fixture';

describe('cliente.adapter', () => {
  it('debe normalizar un cliente con ubicación', () => {
    expect(adaptClienteFromBackend(CLIENTES_FIXTURE[0])).toEqual({
      id: 'cliente-1',
      name: 'Farmacia Central',
      type: 'mayorista',
      email: 'contacto@farmacia.test',
      phone: '+505 8888 1111',
      address: 'Calle 1 #100',
      lat: 12.136,
      lng: -86.251,
      createdAt: '2026-10-21T10:00:00.000Z',
    });
  });

  it('debe tolerar camelCase, nulos y envelopes', () => {
    expect(
      adaptClienteFromBackend({
        id: 'cliente-3',
        nombreCompleto: 'Cliente Tres',
        direccionPrincipal: 'Calle 3',
        lat: '12.5',
        lng: null,
        tipoCliente: 'particular',
      }),
    ).toMatchObject({ id: 'cliente-3', address: 'Calle 3', lat: 12.5, lng: null });
    expect(adaptClientesFromBackend({ data: CLIENTES_FIXTURE })).toHaveLength(2);
    expect(adaptClientesFromBackend([{ id: null }])).toEqual([]);
    expect(adaptClientesFromBackend(null)).toEqual([]);
  });
});
