/** Fixture versionado de `GET /api/v2/auth/negocios` (R-C-8). */
export const BUSINESS_LIST_FIXTURE = {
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
    {
      id: 'n-2',
      codigo: 'restaurante',
      nombre: 'Restaurante',
      vertical_id: 'retail',
      pack_codigo: 'pack_retail_restaurante',
      pack_version: 1,
      es_predeterminado: false,
    },
  ],
};
