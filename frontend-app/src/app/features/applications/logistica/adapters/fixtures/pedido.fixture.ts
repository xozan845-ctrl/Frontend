/** `PedidoResponseDto` real de `GET /field/pedidos`. */
export const PEDIDOS_FIXTURE = [
  {
    id: 'pedido-1',
    cliente: 'Farmacia Central',
    direccion_entrega: 'Calle 1 #100',
    lat: 12.136,
    lng: -86.251,
    estado: 'en_camino',
    ruta_id: 'ruta-1',
    notas: 'Entregar antes de mediodía',
    creado_en: '2026-10-23T09:00:00.000Z',
    actualizado_en: '2026-10-23T10:00:00.000Z',
  },
  {
    id: 'pedido-2',
    cliente: 'Bodega Norte',
    direccion_entrega: 'Carretera Norte km 5',
    lat: null,
    lng: null,
    estado: 'pendiente',
    ruta_id: null,
    notas: '',
    creado_en: '2026-10-23T08:00:00.000Z',
    actualizado_en: '2026-10-23T08:00:00.000Z',
  },
] as const;
