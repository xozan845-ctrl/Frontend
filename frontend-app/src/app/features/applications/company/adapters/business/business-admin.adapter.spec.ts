import {
  adaptBusinessAdminFromBackend,
  adaptBusinessAdminListFromBackend,
} from './business-admin.adapter';

describe('business-admin.adapter', () => {
  it('debe añadir vertical, pack, estado y archivado al negocio base', () => {
    expect(
      adaptBusinessAdminFromBackend({
        id: 'n-1',
        codigo: 'principal',
        nombre: 'Negocio principal',
        vertical_id: 'retail',
        vertical_nombre: 'Retail',
        pack_codigo: 'pack_retail_ecommerce',
        pack_version: 1,
        pack_nombre: 'Retail Ecommerce',
        es_predeterminado: true,
        estado: 'inactivo',
        archivado_en: '2026-12-13T12:00:00.000Z',
      }),
    ).toEqual({
      id: 'n-1',
      code: 'principal',
      name: 'Negocio principal',
      verticalId: 'retail',
      verticalName: 'Retail',
      packCode: 'pack_retail_ecommerce',
      packVersion: 1,
      packName: 'Retail Ecommerce',
      isDefault: true,
      status: 'inactivo',
      archivedAt: '2026-12-13T12:00:00.000Z',
    });
  });

  it('debe devolver null sin id y tolerar envelopes', () => {
    expect(adaptBusinessAdminFromBackend({ nombre: 'Sin id' })).toBeNull();
    expect(adaptBusinessAdminListFromBackend({ data: [{ id: 'n-1' }] })).toHaveLength(1);
    expect(adaptBusinessAdminListFromBackend(null)).toEqual([]);
  });
});
