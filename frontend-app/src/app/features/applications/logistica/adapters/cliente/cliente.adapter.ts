import { unwrapApiListResponse } from '@core/models/api-response.dto';
import { BackendClienteDTO } from '../../models/cliente.dto';
import { ClienteLogistico } from '../../models/cliente.model';

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Normaliza un cliente de campo; `null` si no tiene id. */
export function adaptClienteFromBackend(raw: unknown): ClienteLogistico | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const cliente = raw as BackendClienteDTO;
  if (!cliente.id) return null;
  return {
    id: String(cliente.id),
    name: toText(cliente.nombre_completo ?? cliente.nombreCompleto) || 'Cliente',
    type: toText(cliente.tipo_cliente ?? cliente.tipoCliente) || 'particular',
    email: toText(cliente.email),
    phone: toText(cliente.telefono),
    address: toText(cliente.direccion_principal ?? cliente.direccionPrincipal),
    lat: toNumber(cliente.lat),
    lng: toNumber(cliente.lng),
    createdAt: toText(cliente.creado_en ?? cliente.creadoEn ?? cliente.created_at),
  };
}

export function adaptClientesFromBackend(response: unknown): ClienteLogistico[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptClienteFromBackend(raw))
    .filter((cliente): cliente is ClienteLogistico => cliente !== null);
}
