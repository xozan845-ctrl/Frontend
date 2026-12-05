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
