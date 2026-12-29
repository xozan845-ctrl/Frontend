import { unwrapApiListResponse } from '@core/models/api-response.dto';
import { BackendZonaDTO } from '../../models/zona.dto';
import { Zona } from '../../models/zona.model';

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNullableText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** Normaliza una zona; `null` si no tiene id. */
export function adaptZonaFromBackend(raw: unknown): Zona | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const zona = raw as BackendZonaDTO;
  if (!zona.id) return null;
  return {
    id: String(zona.id),
    companyId: toText(zona.empresa_id ?? zona.empresaId),
    businessId: toNullableText(zona.negocio_id ?? zona.negocioId),
    nombre: toText(zona.nombre),
    codigo: toText(zona.codigo).toLowerCase(),
    color: toNullableText(zona.color),
    activo: zona.activo !== false,
    createdAt: toText(zona.creado_en ?? zona.creadoEn),
    updatedAt: toText(zona.actualizado_en ?? zona.actualizadoEn),
  };
}

/** Lista de zonas tolerante a array directo o envelopes. */
export function adaptZonasFromBackend(response: unknown): Zona[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptZonaFromBackend(raw))
    .filter((zona): zona is Zona => zona !== null);
}
