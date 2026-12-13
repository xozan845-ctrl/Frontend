/** Fixture versionado de `GET /api/v2/empresas/:id/negocios` (R-C-8). */
export const BUSINESS_ADMIN_LIST_FIXTURE = {
  data: [
    {
      id: 'n-1',
      codigo: 'principal',
      nombre: 'Negocio principal',
      vertical_id: 'retail',
      vertical_nombre: 'Retail',
      pack_codigo: 'pack_retail_ecommerce',
      pack_version: 1,
      pack_nombre: 'Retail Ecommerce',
      es_predeterminado: true,
      estado: 'activo',
    },
    {
      id: 'n-2',
      codigo: 'restaurante',
      nombre: 'Restaurante',
      vertical_id: 'retail',
      vertical_nombre: 'Retail',
      pack_codigo: 'pack_retail_restaurante',
      pack_version: 1,
      pack_nombre: 'Retail Restaurante',
      es_predeterminado: false,
      estado: 'inactivo',
      archivado_en: '2026-12-13T12:00:00.000Z',
    },
  ],
};
