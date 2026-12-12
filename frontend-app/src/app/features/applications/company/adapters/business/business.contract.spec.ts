import { adaptBusinessListFromBackend } from './business.adapter';
import { BUSINESS_LIST_FIXTURE } from '../fixtures/business.fixture';

// R-C-8: contrato contra fixture versionado del backend, no contra el servicio en vivo.
describe('business.contract', () => {
  it('debe normalizar la lista de negocios al modelo de dominio', () => {
    expect(adaptBusinessListFromBackend(BUSINESS_LIST_FIXTURE)).toEqual([
      {
        id: 'n-1',
        code: 'principal',
        name: 'Negocio principal',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
        isDefault: true,
      },
      {
        id: 'n-2',
        code: 'restaurante',
        name: 'Restaurante',
        verticalId: 'retail',
        packCode: 'pack_retail_restaurante',
        packVersion: 1,
        isDefault: false,
      },
    ]);
  });
});
