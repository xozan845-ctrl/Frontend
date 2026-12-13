import { adaptBusinessAdminListFromBackend } from './business-admin.adapter';
import { BUSINESS_ADMIN_LIST_FIXTURE } from '../fixtures/business-admin.fixture';

// R-C-8: contrato contra fixture versionado del backend, no contra el servicio en vivo.
describe('business-admin.contract', () => {
  it('debe normalizar la lista administrativa de negocios', () => {
    expect(adaptBusinessAdminListFromBackend(BUSINESS_ADMIN_LIST_FIXTURE)).toEqual([
      {
        id: 'n-1',
        code: 'principal',
        name: 'Negocio principal',
        verticalId: 'retail',
        verticalName: 'Retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
        packName: 'Retail Ecommerce',
        isDefault: true,
        status: 'activo',
      },
      {
        id: 'n-2',
        code: 'restaurante',
        name: 'Restaurante',
        verticalId: 'retail',
        verticalName: 'Retail',
        packCode: 'pack_retail_restaurante',
        packVersion: 1,
        packName: 'Retail Restaurante',
        isDefault: false,
        status: 'inactivo',
        archivedAt: '2026-12-13T12:00:00.000Z',
      },
    ]);
  });
});
