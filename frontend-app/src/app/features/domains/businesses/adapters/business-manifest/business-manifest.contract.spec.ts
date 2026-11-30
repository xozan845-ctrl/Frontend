import retail from './fixtures/retail.fixture.json';
import pharmacy from './fixtures/pharmacy.fixture.json';
import { adaptBusinessManifestFromBackend } from './business-manifest.adapter';

// Respuestas HTTP capturadas el 2026-11-30 en la prueba real con PostgreSQL.
// Son datos de test locales; no representan evidencia de stage.
describe('business manifest contract', () => {
  it('debe conservar packs modelos y capacidades distintos cuando una empresa tiene dos negocios', () => {
    const first = adaptBusinessManifestFromBackend({ data: retail });
    const second = adaptBusinessManifestFromBackend({ data: pharmacy });
    expect(first.companyId).toBe(second.companyId);
    expect(first.businessId).not.toBe(second.businessId);
    expect(first.pack?.code).toBe('pack_retail');
    expect(second.pack?.code).toBe('pack_farmacia');
    expect(first.models[0].code).toBe('comercio');
    expect(second.models[0].code).toBe('comercio_trazable');
    expect(first.features).toContain('agenda.citas');
    expect(second.features).not.toContain('agenda.citas');
    expect(second.features).toContain('inventario.lotes');
  });
});
