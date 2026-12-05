import { unwrapApiListResponse, unwrapApiSingleResponse } from '@core/models/api-response.dto';
import { priceToCents } from '../company-pricing/company-pricing.adapter';
import type { BackendCouponDTO } from '../../models/company-coupon.dto';
import {
  couponTypeLabel,
  type CompanyCoupon,
  type CompanyCouponFormValue,
  type CompanyCouponType,
  type CompanyCouponView,
} from '../../models/company-coupon.model';

function toText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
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

function toType(value: unknown): CompanyCouponType {
  return value === 'monto_fijo' ? 'monto_fijo' : 'porcentaje';
}

/** Normaliza `CuponResponseDto`; `null` sin id o código. */
export function adaptCouponFromBackend(raw: unknown): CompanyCoupon | null {
  const dto = unwrapApiSingleResponse<BackendCouponDTO>(raw);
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
    type: toType(dto.tipo ?? dto.type),
    value: toCount(dto.valor ?? dto.value),
    minPurchaseCents: toCount(
      dto.minimo_compra_cents ?? dto.minimoCompraCents ?? dto.minPurchaseCents,
    ),
    maxDiscountCents: toOptionalCount(
      dto.maximo_descuento_cents ?? dto.maximoDescuentoCents ?? dto.maxDiscountCents,
    ),
    maxUses: toOptionalCount(dto.usos_maximos ?? dto.usosMaximos ?? dto.maxUses),
    currentUses: toCount(dto.usos_actuales ?? dto.usosActuales ?? dto.currentUses),
    from: toText(dto.fecha_desde ?? dto.fechaDesde ?? dto.from),
    to: toText(dto.fecha_hasta ?? dto.fechaHasta ?? dto.to),
    active: dto.activo ?? dto.active ?? true,
    createdAt,
    updatedAt: toText(dto.actualizado_en ?? dto.actualizadoEn, createdAt),
  };
}

/** Normaliza una lista de cupones. */
export function adaptCouponsFromBackend(response: unknown): CompanyCoupon[] {
  return unwrapApiListResponse<unknown>(response)
    .map((raw) => adaptCouponFromBackend(raw))
    .filter((coupon): coupon is CompanyCoupon => coupon !== null);
}

/** Payload de creación/edición de cupón. */
export function couponToPayload(form: CompanyCouponFormValue): Record<string, unknown> {
  return {
    codigo: form.code.trim().toUpperCase(),
    nombre: form.name.trim(),
    tipo: form.type,
    valor: form.type === 'porcentaje' ? Number(form.value) : priceToCents(form.value),
    minimo_compra_cents: form.minPurchase.trim() ? priceToCents(form.minPurchase) : 0,
    maximo_descuento_cents: form.maxDiscount.trim() ? priceToCents(form.maxDiscount) : null,
    usos_maximos: form.maxUses,
    fecha_desde: form.from,
    fecha_hasta: form.to,
    activo: form.active,
  };
}

/** Fila derivada de cupón para la tabla. */
export function buildCouponView(coupon: CompanyCoupon): CompanyCouponView {
  return {
    ...coupon,
    typeLabel: couponTypeLabel(coupon.type),
    valueLabel: coupon.type === 'porcentaje' ? `${coupon.value}%` : (coupon.value / 100).toFixed(2),
    minPurchase: coupon.minPurchaseCents / 100,
    maxDiscount: coupon.maxDiscountCents === null ? null : coupon.maxDiscountCents / 100,
    usesLabel:
      coupon.maxUses === null
        ? `${coupon.currentUses} usos`
        : `${coupon.currentUses} / ${coupon.maxUses}`,
  };
}
