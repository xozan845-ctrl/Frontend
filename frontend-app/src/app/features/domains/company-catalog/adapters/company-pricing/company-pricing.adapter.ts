import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import type { BackendPriceItemDTO, BackendPriceListDTO } from '../../models/company-pricing.dto';
import type {
  CompanyPriceItem,
  CompanyPriceItemFormValue,
  CompanyPriceList,
  CompanyPriceListFormValue,
} from '../../models/company-pricing.model';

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

function toOptionalCount(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
}

/** Normaliza `ListaPrecioResponseDto`; `null` sin id o código. */
export function adaptPriceListFromBackend(raw: unknown): CompanyPriceList | null {
  const dto = unwrapApiSingleResponse<BackendPriceListDTO>(raw);
  if (!dto || typeof dto !== 'object') return null;
  const id = toText(dto.id);
  const code = toText(dto.codigo ?? dto.code);
  if (!id || !code) return null;
  const createdAt = toText(dto.creado_en ?? dto.creadoEn);
  return {
    id,
    companyId: toText(dto.empresa_id ?? dto.empresaId),
    code,
    name: toText(dto.nombre ?? dto.name, code),
    description: toText(dto.descripcion ?? dto.description),
    currency: toText(dto.moneda ?? dto.currency, 'NIO'),
    segmentCode: toText(dto.segmento_codigo ?? dto.segmentoCodigo ?? dto.segmentCode),
    isDefault: toBoolean(dto.predeterminada ?? dto.isDefault),
    active: toBoolean(dto.activo ?? dto.active, true),
    createdAt,
    updatedAt: toText(dto.actualizado_en ?? dto.actualizadoEn, createdAt),
  };
}

/** Normaliza una lista de listas de precio. */
export function adaptPriceListsFromBackend(response: unknown): CompanyPriceList[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptPriceListFromBackend(raw))
    .filter((list): list is CompanyPriceList => list !== null);
}

/** Normaliza `PrecioItemResponseDto`; `null` sin id o item. */
export function adaptPriceItemFromBackend(raw: unknown): CompanyPriceItem | null {
  const dto = unwrapApiSingleResponse<BackendPriceItemDTO>(raw);
  if (!dto || typeof dto !== 'object') return null;
  const id = toText(dto.id);
  const itemId = toText(dto.item_id ?? dto.itemId);
  if (!id || !itemId) return null;
  const createdAt = toText(dto.creado_en ?? dto.creadoEn);
  return {
    id,
    companyId: toText(dto.empresa_id ?? dto.empresaId),
    listId: toText(dto.lista_id ?? dto.listaId ?? dto.listId) || null,
    itemId,
    fromQuantity: toCount(dto.desde_cantidad ?? dto.desdeCantidad ?? dto.fromQuantity, 1),
    toQuantity: toOptionalCount(dto.hasta_cantidad ?? dto.hastaCantidad ?? dto.toQuantity),
    priceCents: toCount(dto.precio_cents ?? dto.precioCents ?? dto.priceCents),
    createdAt,
    updatedAt: toText(dto.actualizado_en ?? dto.actualizadoEn, createdAt),
  };
}

/** Normaliza una lista de precios. */
export function adaptPriceItemsFromBackend(response: unknown): CompanyPriceItem[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptPriceItemFromBackend(raw))
    .filter((item): item is CompanyPriceItem => item !== null);
}

/** Convierte un precio decimal de UI a centavos. */
export function priceToCents(value: string): number {
  const normalized = value.trim().replace(',', '.');
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : 0;
}

/** Payload de creación de lista. */
export function priceListToCreatePayload(form: CompanyPriceListFormValue): Record<string, unknown> {
  return {
    codigo: form.code.trim(),
    nombre: form.name.trim(),
    descripcion: form.description.trim(),
    moneda: form.currency.trim().toUpperCase(),
    segmento_codigo: form.segmentCode.trim(),
    predeterminada: form.isDefault,
  };
}

/** Payload de actualización de lista. */
export function priceListToUpdatePayload(form: CompanyPriceListFormValue): Record<string, unknown> {
  return { ...priceListToCreatePayload(form), activo: form.active };
}

/** Payload de creación de precio. */
export function priceItemToCreatePayload(form: CompanyPriceItemFormValue): Record<string, unknown> {
  return {
    item_id: form.itemId,
    desde_cantidad: form.fromQuantity,
    hasta_cantidad: form.toQuantity,
    precio_cents: priceToCents(form.price),
  };
}

/** Payload de actualización de precio. */
export function priceItemToUpdatePayload(form: CompanyPriceItemFormValue): Record<string, unknown> {
  return {
    desde_cantidad: form.fromQuantity,
    hasta_cantidad: form.toQuantity,
    precio_cents: priceToCents(form.price),
  };
}

/** Importe en centavos a texto decimal para el formulario. */
export function centsToPriceInput(cents: number): string {
  return (Math.max(0, cents) / 100).toFixed(2);
}
