/** Tipo de descuento del cupón. */
export type CompanyCouponType = 'porcentaje' | 'monto_fijo';

/** Cupón de descuento de la empresa (`/catalog/cupones`). */
export interface CompanyCoupon {
  id: string;
  companyId: string;
  code: string;
  name: string;
  type: CompanyCouponType;
  /** Porcentaje (1–100) o monto fijo en centavos, según `type`. */
  value: number;
  minPurchaseCents: number;
  maxDiscountCents: number | null;
  maxUses: number | null;
  currentUses: number;
  /** Fecha local yyyy-mm-dd inclusive. */
  from: string;
  /** Fecha local yyyy-mm-dd inclusive. */
  to: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Datos editables de un cupón. */
export interface CompanyCouponFormValue {
  code: string;
  name: string;
  type: CompanyCouponType;
  /** Valor en la unidad del tipo: porcentaje o importe decimal. */
  value: string;
  /** Compra mínima decimal como string (ej. "500.00"). */
  minPurchase: string;
  /** Descuento máximo decimal como string; vacío = sin tope. */
  maxDiscount: string;
  maxUses: number | null;
  from: string;
  to: string;
  active: boolean;
}

/** Fila derivada de cupón para la tabla. */
export interface CompanyCouponView extends CompanyCoupon {
  typeLabel: string;
  valueLabel: string;
  minPurchase: number;
  maxDiscount: number | null;
  usesLabel: string;
}

/** Validación pura de un cupón; `null` si es válido. */
export function validateCompanyCoupon(form: CompanyCouponFormValue): string | null {
  if (!/^[A-Za-z0-9_-]{2,40}$/.test(form.code.trim())) {
    return 'Usa un código de 2 a 40 letras, números, guion o guion bajo.';
  }
  if (form.name.trim().length < 2) return 'Escribe el nombre del cupón.';
  if (!isLocalDate(form.from) || !isLocalDate(form.to)) return 'Revisa las fechas del cupón.';
  if (Date.parse(form.to) < Date.parse(form.from)) {
    return 'La fecha final no puede ser anterior a la inicial.';
  }
  if (form.type === 'porcentaje') {
    const value = Number(form.value);
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      return 'El porcentaje debe ser un entero entre 1 y 100.';
    }
  } else if (!/^\d+(\.\d{1,2})?$/.test(form.value.trim()) || Number(form.value) <= 0) {
    return 'Revisa el monto del descuento.';
  }
  if (form.minPurchase.trim() && !/^\d+(\.\d{1,2})?$/.test(form.minPurchase.trim())) {
    return 'Revisa la compra mínima.';
  }
  if (form.maxDiscount.trim() && !/^\d+(\.\d{1,2})?$/.test(form.maxDiscount.trim())) {
    return 'Revisa el descuento máximo.';
  }
  if (form.maxUses !== null && (!Number.isInteger(form.maxUses) || form.maxUses < 1)) {
    return 'Los usos máximos deben ser un entero mayor que cero.';
  }
  return null;
}

/** Etiqueta legible del tipo de cupón. */
export function couponTypeLabel(type: CompanyCouponType): string {
  return type === 'porcentaje' ? 'Porcentaje' : 'Monto fijo';
}

function isLocalDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`));
}
