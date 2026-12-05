import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import type {
  BackendSerialUnitDTO,
  BackendSerializationStateDTO,
} from '../../models/company-serial.dto';
import {
  serialStatusLabel,
  type CompanySerialStatus,
  type CompanySerialUnit,
  type CompanySerialUnitFormValue,
  type CompanySerialUnitView,
} from '../../models/company-serial.model';

const STATUSES: readonly CompanySerialStatus[] = [
  'disponible',
  'reservado',
  'vendido',
  'devuelto',
  'baja',
];

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toStatus(value: unknown): CompanySerialStatus {
  return STATUSES.includes(value as CompanySerialStatus)
    ? (value as CompanySerialStatus)
    : 'disponible';
}

function toMetadata(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Normaliza `ItemSerieResponseDto`; `null` sin id o serial. */
export function adaptSerialUnitFromBackend(raw: unknown): CompanySerialUnit | null {
  const dto = unwrapApiSingleResponse<BackendSerialUnitDTO>(raw);
  if (!dto || typeof dto !== 'object') return null;
  const id = toText(dto.id);
  const serial = toText(dto.serial);
  if (!id || !serial) return null;
  const createdAt = toText(dto.creado_en ?? dto.creadoEn);
  return {
    id,
    companyId: toText(dto.empresa_id ?? dto.empresaId),
    itemId: toText(dto.item_id ?? dto.itemId),
    serial,
    imei: toText(dto.imei),
    locationId: toText(dto.ubicacion_id ?? dto.ubicacionId ?? dto.locationId) || null,
    status: toStatus(dto.estado ?? dto.status),
    metadata: toMetadata(dto.metadata),
    createdAt,
    updatedAt: toText(dto.actualizado_en ?? dto.actualizadoEn, createdAt),
  };
}

/** Normaliza una lista de unidades serializadas. */
export function adaptSerialUnitsFromBackend(response: unknown): CompanySerialUnit[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptSerialUnitFromBackend(raw))
    .filter((unit): unit is CompanySerialUnit => unit !== null);
}

/** Normaliza el estado de serialización (`HabilitarSerializacionItemResponseDto`). */
export function adaptSerializationStateFromBackend(response: unknown): boolean | null {
  const dto = unwrapApiSingleResponse<BackendSerializationStateDTO>(response);
  if (!dto || typeof dto !== 'object') return null;
  const value = dto.track_serial ?? dto.trackSerial;
  return typeof value === 'boolean' ? value : null;
}

/** Payload de creación de unidad serializada. */
export function serialUnitToCreatePayload(
  form: CompanySerialUnitFormValue,
): Record<string, unknown> {
  return {
    serial: form.serial.trim(),
    imei: form.imei.trim(),
    ubicacion_id: form.locationId.trim() || null,
    metadata: {},
  };
}

/** Payload de actualización de unidad serializada. */
export function serialUnitToUpdatePayload(
  form: CompanySerialUnitFormValue,
): Record<string, unknown> {
  return {
    serial: form.serial.trim(),
    imei: form.imei.trim(),
    ubicacion_id: form.locationId.trim() || null,
    estado: form.status,
    metadata: {},
  };
}

/** Fila derivada de unidad serializada. */
export function buildSerialUnitView(unit: CompanySerialUnit): CompanySerialUnitView {
  return { ...unit, statusLabel: serialStatusLabel(unit.status) };
}
