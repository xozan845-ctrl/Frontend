import retail from './fixtures/retail.fixture.json';
import { adaptBusinessManifestFromBackend } from './business-manifest.adapter';

describe('business manifest validation', () => {
  it('conserva el ámbito fiscal de empresa y permite un pack nulo sin inventarlo', () => {
    const result = adaptBusinessManifestFromBackend({
      ...retail,
      negocio_id: null,
      vertical_id: null,
      pack: null,
      region_tributaria: null,
    });
    expect(result.pack).toBeNull();
    expect(result.region).toBeNull();
    expect(result.businessId).toBeNull();
    expect(result.verticalId).toBeNull();
    expect(adaptBusinessManifestFromBackend(retail).region?.currencyIso).toBe(
      retail.region_tributaria.moneda_iso,
    );
  });
  it('acepta features fiscales declaradas en la región aunque no estén en las capacidades operativas', () => {
    const raw = structuredClone(retail);
    raw.features.push('fiscal.extra');
    expect(
      adaptBusinessManifestFromBackend({
        ...raw,
        region_tributaria: { ...raw.region_tributaria, features: ['fiscal.extra'] },
      }).features,
    ).toContain('fiscal.extra');
  });
  it.each([
    { ...retail, capacidades: [...retail.capacidades, retail.capacidades[0]] },
    { ...retail, modelos: [{ ...retail.modelos[0], descripcion: null }] },
    { ...retail, region_tributaria: { ...retail.region_tributaria, tasa_iva: '15' } },
    { ...retail, region_tributaria: { ...retail.region_tributaria, tasa_iva: -1 } },
    { ...retail, region_tributaria: { ...retail.region_tributaria, tasa_iva: Infinity } },
  ])('rechaza duplicados y metadatos fiscales o modelos mal formados', (raw) =>
    expect(() => adaptBusinessManifestFromBackend(raw)).toThrow(),
  );
  it.each([
    null,
    [],
    {},
    { ...retail, empresa_id: 'invalid' },
    { ...retail, modelos: null },
    { ...retail, capacidades: [] },
  ])('debe rechazar el contrato cuando su identidad o composición no es válida: %j', (raw) => {
    expect(() => adaptBusinessManifestFromBackend(raw)).toThrow();
  });

  it('debe rechazar una feature cuando su capacidad está desactivada', () => {
    expect(() =>
      adaptBusinessManifestFromBackend({
        ...retail,
        capacidades: retail.capacidades.map((capability) => ({ ...capability, activo: false })),
      }),
    ).toThrow('feature sin capacidad activa');
  });

  it('debe conservar una feature desconocida como dato cuando procede de una capacidad activa', () => {
    const raw = structuredClone(retail);
    raw.features.push('capacidad.futura');
    raw.capacidades[0].features.push('capacidad.futura');
    expect(adaptBusinessManifestFromBackend(raw).features).toContain('capacidad.futura');
  });
});
