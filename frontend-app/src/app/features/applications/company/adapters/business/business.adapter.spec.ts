import { adaptBusinessListFromBackend } from './business.adapter';

describe('adaptBusinessListFromBackend', () => {
  it('normaliza el envelope y los campos del negocio', () => {
    const negocios = adaptBusinessListFromBackend({
      data: [
        {
          id: 'n-1',
          codigo: 'principal',
          nombre: 'Negocio principal',
          vertical_id: 'retail',
          pack_codigo: 'pack_retail_ecommerce',
          pack_version: 1,
          es_predeterminado: true,
        },
      ],
    });

    expect(negocios).toEqual([
      {
        id: 'n-1',
        code: 'principal',
        name: 'Negocio principal',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
        isDefault: true,
      },
    ]);
  });

  it('normaliza pack_version numérico en string', () => {
    const negocios = adaptBusinessListFromBackend({
      data: [{ id: 'n-1', nombre: 'Negocio', pack_version: '3' }],
    });

    expect(negocios[0].packVersion).toBe(3);
  });

  it('descarta filas sin id y acepta un array plano', () => {
    expect(adaptBusinessListFromBackend([null, {}, { id: 'n-2', nombre: 'Sucursal' }])).toEqual([
      {
        id: 'n-2',
        code: 'n-2',
        name: 'Sucursal',
        verticalId: '',
        isDefault: false,
      },
    ]);
  });
});
