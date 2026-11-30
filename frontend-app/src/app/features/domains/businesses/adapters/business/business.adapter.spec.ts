import { adaptBusinessesFromBackend } from './business.adapter';

const business = {
  id: '11111111-1111-4111-8111-111111111111',
  empresa_id: '22222222-2222-4222-8222-222222222222',
  codigo: 'centro',
  nombre: 'Centro',
  vertical_id: 'retail',
  pack_codigo: 'pack_retail',
  pack_version: 1,
  estado: 'activo',
  es_predeterminado: true,
};

describe('business adapter', () => {
  it('debe separar empresa negocio y metadatos cuando el listado tiene envelope', () => {
    expect(adaptBusinessesFromBackend({ data: [business] })[0]).toMatchObject({
      id: business.id,
      companyId: business.empresa_id,
      pack: { code: 'pack_retail', version: 1 },
    });
  });
  it.each([
    { pack_version: null },
    { estado: 'desconocido' },
    { empresa_id: 'invalid' },
    { es_predeterminado: 'true' },
  ])('debe rechazar un negocio cuando el contrato es incoherente: %j', (patch) => {
    expect(() => adaptBusinessesFromBackend([{ ...business, ...patch }])).toThrow();
  });
  it('debe rechazar la lista cuando el servidor duplica el negocio', () => {
    expect(() => adaptBusinessesFromBackend([business, business])).toThrow('duplicados');
  });
});
