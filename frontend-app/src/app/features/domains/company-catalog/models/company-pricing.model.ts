/** Lista de precio o segmento comercial de la empresa. */
export interface CompanyPriceList {
  id: string;
  companyId: string;
  code: string;
  name: string;
  description: string;
  currency: string;
  segmentCode: string;
  isDefault: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Datos editables de una lista de precio. */
export interface CompanyPriceListFormValue {
  code: string;
  name: string;
  description: string;
  currency: string;
  segmentCode: string;
  isDefault: boolean;
  active: boolean;
}

/** Precio o rango de cantidad dentro de una lista. */
export interface CompanyPriceItem {
  id: string;
  companyId: string;
  listId: string | null;
  itemId: string;
  fromQuantity: number;
  toQuantity: number | null;
  /** Precio en centavos, tal como lo persiste el backend. */
  priceCents: number;
  createdAt: string;
  updatedAt: string;
}

/** Datos editables de un precio de lista. */
export interface CompanyPriceItemFormValue {
  itemId: string;
  fromQuantity: number;
  toQuantity: number | null;
  /** Precio decimal como string (ej. "1500.00"). */
  price: string;
}

/** Fila derivada de precio para la tabla (producto y precio legibles). */
export interface CompanyPriceItemView extends CompanyPriceItem {
  productName: string;
  price: number;
}

/** Tarifa por rango de fechas de un producto o servicio. */
export interface CompanyTariff {
  id: string;
  companyId: string;
  itemId: string;
  /** Fecha local yyyy-mm-dd inclusive. */
  from: string;
  /** Fecha local yyyy-mm-dd inclusive. */
  to: string;
  priceCents: number;
  createdAt: string;
  updatedAt: string;
}

/** Datos editables de una tarifa. */
export interface CompanyTariffFormValue {
  from: string;
  to: string;
  /** Precio decimal como string (ej. "250.00"). */
  price: string;
}

/** Escala de cantidad de un producto. */
export interface CompanyScale {
  id: string;
  companyId: string;
  itemId: string;
  fromQuantity: number;
  toQuantity: number | null;
  priceCents: number;
  createdAt: string;
  updatedAt: string;
}

/** Fila derivada de tarifa para la tabla. */
export interface CompanyTariffView extends CompanyTariff {
  price: number;
}

/** Fila derivada de escala para la tabla. */
export interface CompanyScaleView extends CompanyScale {
  price: number;
}

/** Datos editables de una escala. */
export interface CompanyScaleFormValue {
  fromQuantity: number;
  toQuantity: number | null;
  /** Precio decimal como string (ej. "1500.00"). */
  price: string;
}

/** Validación pura de una tarifa; `null` si es válida. */
export function validateCompanyTariff(form: CompanyTariffFormValue): string | null {
  if (!isLocalDate(form.from) || !isLocalDate(form.to)) return 'Revisa las fechas de la tarifa.';
  if (Date.parse(form.to) < Date.parse(form.from)) {
    return 'La fecha final no puede ser anterior a la inicial.';
  }
  if (!/^\d+(\.\d{1,2})?$/.test(form.price.trim())) return 'Revisa el precio de la tarifa.';
  return null;
}

/** Validación pura de una escala; `null` si es válida. */
export function validateCompanyScale(form: CompanyScaleFormValue): string | null {
  if (!Number.isInteger(form.fromQuantity) || form.fromQuantity < 1) {
    return 'La cantidad desde debe ser un entero mayor que cero.';
  }
  if (
    form.toQuantity !== null &&
    (!Number.isInteger(form.toQuantity) || form.toQuantity < form.fromQuantity)
  ) {
    return 'La cantidad hasta debe ser mayor o igual que la cantidad desde.';
  }
  if (!/^\d+(\.\d{1,2})?$/.test(form.price.trim())) return 'Revisa el precio de la escala.';
  return null;
}

function isLocalDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00`));
}

/** Validación pura de una lista de precio; `null` si es válida. */
export function validateCompanyPriceList(form: CompanyPriceListFormValue): string | null {
  if (!/^[a-z][a-z0-9_-]{1,39}$/.test(form.code.trim())) {
    return 'Usa un código de 2 a 40 caracteres en minúsculas, números, guion o guion bajo.';
  }
  if (form.name.trim().length < 2) return 'Escribe el nombre de la lista.';
  if (!/^[A-Za-z]{3}$/.test(form.currency.trim())) {
    return 'La moneda debe ser un código ISO de tres letras.';
  }
  return null;
}

/** Validación pura de un precio de lista; `null` si es válido. */
export function validateCompanyPriceItem(form: CompanyPriceItemFormValue): string | null {
  if (!form.itemId.trim()) return 'Selecciona un producto.';
  if (!Number.isInteger(form.fromQuantity) || form.fromQuantity < 1) {
    return 'La cantidad desde debe ser un entero mayor que cero.';
  }
  if (
    form.toQuantity !== null &&
    (!Number.isInteger(form.toQuantity) || form.toQuantity < form.fromQuantity)
  ) {
    return 'La cantidad hasta debe ser mayor o igual que la cantidad desde.';
  }
  if (!/^\d+(\.\d{1,2})?$/.test(form.price.trim())) return 'Revisa el precio.';
  return null;
}
