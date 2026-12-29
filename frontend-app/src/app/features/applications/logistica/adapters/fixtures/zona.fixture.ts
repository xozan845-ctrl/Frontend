/** `ZonaResponseDto` real de `GET /logistica/zonas`. */
export const ZONAS_FIXTURE = [
  {
    id: 'zona-1',
    empresa_id: 'empresa-demo',
    negocio_id: null,
    nombre: 'Centro histórico',
    codigo: 'centro-1',
    color: '#2563eb',
    activo: true,
    creado_en: '2026-10-21T10:00:00.000Z',
    actualizado_en: '2026-10-22T10:00:00.000Z',
  },
  {
    id: 'zona-2',
    empresa_id: 'empresa-demo',
    negocio_id: 'negocio-1',
    nombre: 'Zona Norte',
    codigo: 'norte',
    color: '#16a34a',
    activo: false,
    creado_en: '2026-10-20T10:00:00.000Z',
    actualizado_en: '2026-10-22T11:00:00.000Z',
  },
] as const;
