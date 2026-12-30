import {
  adaptCompanyStoreFromBackend,
  adaptCompanyStoresFromBackend,
} from './company-store.adapter';
import { COMPANY_STORES_FIXTURE } from '../fixtures/company-portal.fixture';

describe('company-store.adapter', () => {
  it('debe normalizar una tienda de la empresa', () => {
    expect(adaptCompanyStoreFromBackend(COMPANY_STORES_FIXTURE[0])).toEqual({
      id: 'tienda-1',
      companyId: 'empresa-1',
      ownerUserId: 'user-1',
      sellerId: 'vendedor-1',
      name: 'Tienda Centro',
      description: 'Sucursal central',
      createdAt: '2026-10-21T10:00:00.000Z',
    });
  });

  it('debe mapear el negocio de la tienda para filtrar selectores por negocio', () => {
    expect(
      adaptCompanyStoreFromBackend({
        ...COMPANY_STORES_FIXTURE[0],
        negocio_id: 'negocio-1',
      }),
    ).toMatchObject({ businessId: 'negocio-1' });
    expect(
      adaptCompanyStoreFromBackend({
        ...COMPANY_STORES_FIXTURE[0],
        negocioId: 'negocio-2',
      }),
    ).toMatchObject({ businessId: 'negocio-2' });
  });

  it('debe mapear el logo de la tienda cuando viene en snake_case o camelCase', () => {
    expect(
      adaptCompanyStoreFromBackend({
        ...COMPANY_STORES_FIXTURE[0],
        logo_objeto_id: 'logo-1',
        logo_url: '/api/v1/storage/public/objetos/logo-1',
      }),
    ).toMatchObject({
      logoObjectId: 'logo-1',
      logoUrl: '/api/v1/storage/public/objetos/logo-1',
    });
    expect(
      adaptCompanyStoreFromBackend({
        ...COMPANY_STORES_FIXTURE[0],
        logoObjectId: 'logo-2',
        imagenUrl: '/img/tienda.png',
      }),
    ).toMatchObject({ logoObjectId: 'logo-2', logoUrl: '/img/tienda.png' });
  });

  it('debe omitir el logo cuando viene vacío o ausente', () => {
    const store = adaptCompanyStoreFromBackend({
      ...COMPANY_STORES_FIXTURE[0],
      logo_objeto_id: null,
      logo_url: '',
      imagen_url: null,
    });

    expect(store).not.toHaveProperty('logoObjectId');
    expect(store).not.toHaveProperty('logoUrl');
  });

  it('debe tolerar campos ausentes', () => {
    expect(
      adaptCompanyStoreFromBackend({
        id: 'tienda-4',
        empresa_id: null,
        vendedor_id: null,
        nombre: null,
      }),
    ).toMatchObject({
      id: 'tienda-4',
      companyId: '',
      sellerId: '',
      name: 'Tienda',
    });
  });

  it('debe desenvolver la tienda de una respuesta con envelope { data }', () => {
    expect(
      adaptCompanyStoreFromBackend({
        data: COMPANY_STORES_FIXTURE[0],
        meta: { statusCode: 201 },
      }),
    ).toMatchObject({ id: 'tienda-1', name: 'Tienda Centro' });
  });

  it('debe tolerar camelCase, envelopes y descartar sin id', () => {
    expect(
      adaptCompanyStoreFromBackend({
        id: 'tienda-3',
        empresaId: 'e',
        vendedorId: 'v',
        nombre: 'Norte',
      }),
    ).toMatchObject({ id: 'tienda-3', name: 'Norte' });
    expect(adaptCompanyStoresFromBackend({ data: COMPANY_STORES_FIXTURE })).toHaveLength(2);
    expect(adaptCompanyStoresFromBackend([{ nombre: 'sin id' }])).toEqual([]);
    expect(adaptCompanyStoresFromBackend(null)).toEqual([]);
  });

  it('debe normalizar la ubicación de la tienda en snake_case y camelCase', () => {
    expect(
      adaptCompanyStoreFromBackend({
        id: 'tienda-5',
        nombre: 'Sucursal',
        direccion: 'Calle 1 #100',
        ciudad: 'Managua',
        departamento: 'Managua',
        pais: 'Nicaragua',
        latitud: '12.136',
        longitud: -86.251,
        telefono: '+505 8888-0001',
      }),
    ).toMatchObject({
      address: 'Calle 1 #100',
      city: 'Managua',
      department: 'Managua',
      country: 'Nicaragua',
      latitude: 12.136,
      longitude: -86.251,
      phone: '+505 8888-0001',
    });

    expect(
      adaptCompanyStoreFromBackend({
        id: 'tienda-6',
        nombre: 'Sucursal',
        location: { address: 'Carretera Norte km 5', latitude: 12.15, longitude: -86.26 },
      }),
    ).toMatchObject({
      address: 'Carretera Norte km 5',
      latitude: 12.15,
      longitude: -86.26,
    });
  });
});
