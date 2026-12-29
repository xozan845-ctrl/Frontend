import { unwrapApiListResponse } from '@core/models/api-response.dto';
import { BackendPedidoDTO } from '../../models/pedido.dto';
import { Pedido } from '../../models/pedido.model';

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Normaliza un pedido; `null` si no tiene id. */
export function adaptPedidoFromBackend(raw: unknown): Pedido | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const pedido = raw as BackendPedidoDTO;
  if (!pedido.id) return null;

  return {
    id: String(pedido.id),
    cliente: toText(pedido.cliente) || 'Cliente',
    address: toText(pedido.direccion_entrega ?? pedido.direccionEntrega),
    lat: toNumber(pedido.lat),
    lng: toNumber(pedido.lng),
    status: toText(pedido.estado) || 'pendiente',
    routeId: toText(pedido.ruta_id ?? pedido.rutaId) || null,
    notes: toText(pedido.notas),
    createdAt: toText(pedido.creado_en ?? pedido.creadoEn ?? pedido.created_at),
    updatedAt: toText(pedido.actualizado_en ?? pedido.actualizadoEn ?? pedido.updated_at),
  };
}

/** Lista de pedidos tolerante a array directo o envelopes. */
export function adaptPedidosFromBackend(response: unknown): Pedido[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptPedidoFromBackend(raw))
    .filter((pedido): pedido is Pedido => pedido !== null);
}
