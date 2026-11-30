import { canUseBusinessFeature } from './business-module.model';
import { adaptBusinessManifestFromBackend } from '../adapters/business-manifest/business-manifest.adapter';
import retail from '../adapters/business-manifest/fixtures/retail.fixture.json';
const manifest = adaptBusinessManifestFromBackend(retail);

describe('business module composition', () => {
  it('debe permitir una feature cuando capacidad y permiso están activos', () => {
    expect(
      canUseBusinessFeature(
        manifest,
        'agenda.citas',
        'agenda_recursos',
        ['agenda.leer'],
        'agenda.leer',
      ),
    ).toBe(true);
  });
  it.each([
    [null, 'agenda.citas', 'agenda_recursos', ['agenda.leer']],
    [manifest, 'desconocida.feature', 'agenda_recursos', ['agenda.leer']],
    [manifest, 'agenda.citas', 'capacidad_ajena', ['agenda.leer']],
    [manifest, 'agenda.citas', 'agenda_recursos', []],
  ] as const)(
    'debe denegar composición incompleta sin inferir la vertical',
    (data, feature, capability, permissions) => {
      expect(canUseBusinessFeature(data, feature, capability, permissions, 'agenda.leer')).toBe(
        false,
      );
    },
  );
});
