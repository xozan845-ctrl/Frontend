import {
  adaptClientFromBackend,
  adaptClientsFromBackend,
  clientToPayload,
  clientsImportToPayload,
} from './clients-api.adapter';

const BACKEND = {
  id: 'client-1',
  name: 'Carla',
  phone: '8888',
  email: 'CARLA@CORREO.COM',
  company: 'Norte',
  buyerId: 'buyer-1',
  source: 'import',
  createdAt: '2026-01-15T12:00:00.000Z',
};

describe('clients-api.adapter', () => {
  it('normaliza un cliente del API', () => {
    expect(adaptClientFromBackend(BACKEND)).toEqual({
      id: 'client-1',
      name: 'Carla',
      phone: '8888',
      email: 'carla@correo.com',
      company: 'Norte',
      buyerId: 'buyer-1',
      source: 'import',
      createdAt: '2026-01-15T12:00:00.000Z',
    });
  });

  it('desempaqueta el envelope { data, meta } del API', () => {
    expect(adaptClientFromBackend({ data: BACKEND, meta: {} })).toMatchObject({
      id: 'client-1',
      name: 'Carla',
    });
    expect(adaptClientsFromBackend({ data: [BACKEND], meta: {} })).toHaveLength(1);
  });

  it('descarta clientes inválidos y tolera listas', () => {
    expect(adaptClientFromBackend({ id: 'client-1' })).toBeNull();
    expect(adaptClientsFromBackend([null, BACKEND])).toHaveLength(1);
    expect(adaptClientsFromBackend('no-array')).toEqual([]);
  });

  it('construye payloads de alta e importación', () => {
    expect(
      clientToPayload({
        name: ' Carla ',
        phone: ' 8888 ',
        email: ' CARLA@CORREO.COM ',
        company: ' Norte ',
        buyerId: ' buyer-1 ',
      }),
    ).toEqual({
      name: 'Carla',
      phone: '8888',
      email: 'carla@correo.com',
      company: 'Norte',
      buyerId: 'buyer-1',
      source: 'manual',
    });

    expect(
      clientsImportToPayload([{ name: ' Carla ', email: ' CARLA@CORREO.COM ' }, { name: 'Pedro' }]),
    ).toEqual({
      clientes: [
        { name: 'Carla', phone: '', email: 'carla@correo.com', company: '', buyerId: '' },
        { name: 'Pedro', phone: '', email: '', company: '', buyerId: '' },
      ],
    });
  });
});
