import { adaptZonasFromBackend } from './zona.adapter';
import { ZONAS_FIXTURE } from '../fixtures/zona.fixture';

describe('zona.contract', () => {
  it('normaliza las zonas del contrato del backend', () => {
    const zonas = adaptZonasFromBackend({ data: ZONAS_FIXTURE, meta: {} });
    expect(zonas).toHaveLength(2);
    expect(zonas[0]).toMatchObject({
      id: 'zona-1',
      nombre: 'Centro histórico',
      codigo: 'centro-1',
      activo: true,
    });
    expect(zonas[1]).toMatchObject({ id: 'zona-2', activo: false, businessId: 'negocio-1' });
  });
});
