import { adaptZonaFromBackend, adaptZonasFromBackend } from './zona.adapter';
import { ZONAS_FIXTURE } from '../fixtures/zona.fixture';

describe('zona.adapter', () => {
  it('debe normalizar una zona activa', () => {
    expect(adaptZonaFromBackend(ZONAS_FIXTURE[0])).toEqual({
      id: 'zona-1',
      companyId: 'empresa-demo',
      businessId: null,
      nombre: 'Centro histórico',
      codigo: 'centro-1',
      color: '#2563eb',
      activo: true,
      createdAt: '2026-10-21T10:00:00.000Z',
      updatedAt: '2026-10-22T10:00:00.000Z',
    });
  });

  it('debe tolerar camelCase, códigos en mayúscula, nulos y envelopes', () => {
    expect(
      adaptZonaFromBackend({
        id: 'zona-3',
        empresaId: 'empresa-3',
        negocioId: 'negocio-3',
        nombre: 'Sur',
        codigo: 'SUR_1',
        color: '  ',
        activo: false,
      }),
    ).toMatchObject({
      id: 'zona-3',
      companyId: 'empresa-3',
      businessId: 'negocio-3',
      codigo: 'sur_1',
      color: null,
      activo: false,
    });
    expect(adaptZonasFromBackend({ data: ZONAS_FIXTURE })).toHaveLength(2);
    expect(adaptZonasFromBackend([{ id: null }])).toEqual([]);
    expect(adaptZonasFromBackend(null)).toEqual([]);
  });

  it('debe tolerar entradas inválidas, defaults y listas envueltas', () => {
    expect(adaptZonaFromBackend(null)).toBeNull();
    expect(adaptZonaFromBackend([])).toBeNull();
    expect(adaptZonaFromBackend({ id: null })).toBeNull();
    expect(
      adaptZonaFromBackend({
        id: 'zona-4',
        nombre: 123,
        codigo: null,
        color: '   ',
        activo: undefined,
      }),
    ).toMatchObject({ id: 'zona-4', nombre: '', codigo: '', color: null, activo: true });
    expect(
      adaptZonaFromBackend({ id: 'zona-5', nombre: 'Norte', codigo: 'N', color: null }),
    ).toMatchObject({
      activo: true,
    });
    expect(adaptZonasFromBackend([{ id: 'zona-6', nombre: 'A', codigo: 'a' }])).toHaveLength(1);
    expect(
      adaptZonasFromBackend({ items: [{ id: 'zona-7', nombre: 'B', codigo: 'b' }] }),
    ).toHaveLength(1);
    expect(adaptZonasFromBackend({ results: [] })).toEqual([]);
  });
});
