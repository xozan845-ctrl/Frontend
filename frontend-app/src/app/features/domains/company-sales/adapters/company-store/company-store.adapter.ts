import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import {
  BackendCompanyStoreDTO,
  BackendCompanyStoreLocationDTO,
} from '../../models/company-store.dto';
import { CompanyStore } from '../../models/company-store.model';

function toText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toNumber(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? Math.min(100, Math.max(0, parsed)) : 0;
}

function readText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function readCoordinate(...values: unknown[]): number | null {
  for (const value of values) {
    const parsed =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim()
          ? Number(value)
          : Number.NaN;
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function nestedLocation(store: BackendCompanyStoreDTO): BackendCompanyStoreLocationDTO | null {
  for (const value of [store.ubicacion, store.location]) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value as BackendCompanyStoreLocationDTO;
    }
  }
  return null;
}

/** Normaliza una tienda de la empresa (directa o envuelta en `{ data }`); `null` sin id. */
export function adaptCompanyStoreFromBackend(raw: unknown): CompanyStore | null {
  const payload = unwrapApiSingleResponse(raw);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
  const store = payload as BackendCompanyStoreDTO;
  if (!store.id) return null;

  const location = nestedLocation(store);
  const address = readText(
    store.direccion,
    store.address,
    typeof store.ubicacion === 'string' ? store.ubicacion : undefined,
    typeof store.location === 'string' ? store.location : undefined,
    location?.direccion,
    location?.address,
  );
  const city = readText(store.ciudad, store.city, location?.ciudad, location?.city);
  const department = readText(
    store.departamento,
    store.department,
    location?.departamento,
    location?.department,
  );
  const country = readText(store.pais, store.country, location?.pais, location?.country);
  const latitude = readCoordinate(
    store.latitud,
    store.latitude,
    store.lat,
    store.ubicacion_lat,
    location?.latitud,
    location?.latitude,
    location?.lat,
  );
  const longitude = readCoordinate(
    store.longitud,
    store.longitude,
    store.lng,
    store.lon,
    store.ubicacion_lng,
    location?.longitud,
    location?.longitude,
    location?.lng,
    location?.lon,
  );
  const phone = readText(store.telefono, store.phone, store.whatsapp, store.celular);

  const logoObjectId = toText(store.logo_objeto_id ?? store.logoObjectId);
  const logoUrl = toText(store.logo_url ?? store.logoUrl ?? store.imagen_url ?? store.imagenUrl);

  return {
    id: String(store.id),
    companyId: toText(store.empresa_id ?? store.empresaId),
    ownerUserId: toText(store.propietario_usuario_id ?? store.propietarioUsuarioId),
    sellerId: toText(store.vendedor_id ?? store.vendedorId),
    name: toText(store.nombre) || 'Tienda',
    description: toText(store.descripcion),
    ...(address ? { address } : {}),
    ...(city ? { city } : {}),
    ...(department ? { department } : {}),
    ...(country ? { country } : {}),
    ...(latitude !== null ? { latitude } : {}),
    ...(longitude !== null ? { longitude } : {}),
    ...(phone ? { phone } : {}),
    ...(logoObjectId ? { logoObjectId } : {}),
    ...(logoUrl ? { logoUrl } : {}),
    participationPercentage: toNumber(
      store.participacion_porcentaje ?? store.participacionPorcentaje,
    ),
    createdAt: toText(store.creado_en ?? store.creadoEn),
  };
}

/** Lista de tiendas de la empresa tolerante a array o envelopes. */
export function adaptCompanyStoresFromBackend(response: unknown): CompanyStore[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptCompanyStoreFromBackend(raw))
    .filter((store): store is CompanyStore => store !== null);
}
