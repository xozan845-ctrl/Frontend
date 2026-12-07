import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import type {
  BackendLocationDTO,
  BackendLocationStockDTO,
} from '../../models/company-location.dto';
import type {
  CompanyLocation,
  CompanyLocationFormValue,
  CompanyLocationStock,
  CompanyLocationType,
  CompanyTransferFormValue,
} from '../../models/company-location.model';

const TYPES: readonly CompanyLocationType[] = ['bodega', 'sucursal', 'almacen', 'otro'];

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function toBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function toCount(value: unknown, fallback = 0): number {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : fallback;
}

function toType(value: unknown): CompanyLocationType {
  return TYPES.includes(value as CompanyLocationType) ? (value as CompanyLocationType) : 'bodega';
}

/** Normaliza `UbicacionResponseDto`; `null` sin id o código. */
export function adaptLocationFromBackend(raw: unknown): CompanyLocation | null {
  const dto = unwrapApiSingleResponse<BackendLocationDTO>(raw);
  if (!dto || typeof dto !== 'object') return null;
  const id = toText(dto.id);
  const code = toText(dto.codigo ?? dto.code);
  if (!id || !code) return null;
  const createdAt = toText(dto.creado_en ?? dto.creadoEn);
  return {
    id,
    companyId: toText(dto.empresa_id ?? dto.empresaId),
    businessId: toText(dto.negocio_id ?? dto.negocioId) || null,
    code,
    name: toText(dto.nombre ?? dto.name, code),
    type: toType(dto.tipo ?? dto.type),
    address: toText(dto.direccion ?? dto.address),
    isDefault: toBoolean(dto.predeterminada ?? dto.isDefault),
    active: toBoolean(dto.activo ?? dto.active, true),
    createdAt,
    updatedAt: toText(dto.actualizado_en ?? dto.actualizadoEn, createdAt),
  };
}

/** Normaliza una lista de ubicaciones. */
export function adaptLocationsFromBackend(response: unknown): CompanyLocation[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptLocationFromBackend(raw))
    .filter((location): location is CompanyLocation => location !== null);
}

/** Normaliza una fila de stock por ubicación. */
export function adaptLocationStockFromBackend(raw: unknown): CompanyLocationStock | null {
  const dto = unwrapApiListResponse<unknown>([raw])[0] as BackendLocationStockDTO | undefined;
  if (!dto || typeof dto !== 'object') return null;
  const itemId = toText(dto.item_id ?? dto.itemId);
  const locationId = toText(dto.ubicacion_id ?? dto.ubicacionId ?? dto.locationId);
  if (!itemId || !locationId) return null;
  return {
    locationId,
    locationCode: toText(dto.ubicacion_codigo ?? dto.ubicacionCodigo ?? dto.locationCode),
    locationName: toText(dto.ubicacion_nombre ?? dto.ubicacionNombre ?? dto.locationName),
    itemId,
    sku: toText(dto.sku),
    name: toText(dto.nombre ?? dto.name, 'Producto'),
    stock: toCount(dto.stock),
    totalStock: toCount(dto.stock_total ?? dto.stockTotal),
  };
}

/** Normaliza una lista de stock. */
export function adaptLocationStockListFromBackend(response: unknown): CompanyLocationStock[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptLocationStockFromBackend(raw))
    .filter((row): row is CompanyLocationStock => row !== null);
}

/** Payload de creación de ubicación. */
export function locationToCreatePayload(form: CompanyLocationFormValue): Record<string, unknown> {
  return {
    codigo: form.code.trim(),
    nombre: form.name.trim(),
    tipo: form.type,
    direccion: form.address.trim(),
    predeterminada: form.isDefault,
  };
}

/** Payload de actualización de ubicación. */
export function locationToUpdatePayload(form: CompanyLocationFormValue): Record<string, unknown> {
  return { ...locationToCreatePayload(form), activo: form.active };
}

/** Payload de transferencia. */
export function transferToPayload(form: CompanyTransferFormValue): Record<string, unknown> {
  return {
    item_id: form.itemId,
    origen_id: form.originId,
    destino_id: form.destinationId,
    cantidad: form.quantity,
  };
}
