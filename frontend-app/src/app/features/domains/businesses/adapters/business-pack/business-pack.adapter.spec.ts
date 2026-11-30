import { adaptPackFromBackend, adaptVerticalsFromBackend } from './business-pack.adapter';
describe('business pack adapter', () => {
  it('debe conservar las regiones cuando adapta un pack versionado', () => {
    expect(
      adaptPackFromBackend({
        codigo: 'pack_retail',
        version: 1,
        vertical_codigo: 'retail',
        nombre: 'Comercio',
        config: {},
        regiones: [{ codigo: 'NI' }],
      }),
    ).toMatchObject({ code: 'pack_retail', version: 1, regions: ['NI'] });
  });
  it('debe ofrecer solo verticales activas cuando el catálogo incluye bajas', () => {
    expect(
      adaptVerticalsFromBackend({
        data: [
          { codigo: 'retail', nombre: 'Comercio', activo: true },
          { codigo: 'legacy', nombre: 'Anterior', activo: false },
        ],
      }),
    ).toHaveLength(1);
  });
  it('debe rechazar un pack cuando no declara sus regiones', () => {
    expect(() =>
      adaptPackFromBackend({
        codigo: 'pack_retail',
        version: 1,
        vertical_codigo: 'retail',
        nombre: 'Comercio',
        config: {},
      }),
    ).toThrow();
  });
});
