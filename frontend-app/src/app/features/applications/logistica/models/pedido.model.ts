/** Pedido de entrega en ruta (`field.pedidos`). */
export interface Pedido {
  id: string;
  cliente: string;
  address: string;
  lat: number | null;
  lng: number | null;
  status: string;
  routeId: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const PEDIDO_STATUSES = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'asignado', label: 'Asignado' },
  { value: 'en_camino', label: 'En camino' },
  { value: 'entregado', label: 'Entregado' },
  { value: 'fallido', label: 'Fallido' },
  { value: 'cancelado', label: 'Cancelado' },
] as const;

const STATUS_LABELS: Readonly<Record<string, string>> = Object.fromEntries(
  PEDIDO_STATUSES.map((item) => [item.value, item.label]),
);

/** Etiqueta legible del estado de un pedido. */
export function pedidoStatusLabel(status: string | undefined | null): string {
  if (!status) return '';
  return STATUS_LABELS[status] ?? status;
}
