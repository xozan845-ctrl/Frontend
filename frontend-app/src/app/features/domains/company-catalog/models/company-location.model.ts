/** Tipo de ubicación de inventario. */
export type CompanyLocationType = 'bodega' | 'sucursal' | 'almacen' | 'otro';

/** Ubicación de inventario (`/admin/ubicaciones`). */
export interface CompanyLocation {
  id: string;
  companyId: string;
  businessId: string | null;
  code: string;
  name: string;
  type: CompanyLocationType;
  address: string;
  isDefault: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Datos editables de una ubicación. */
export interface CompanyLocationFormValue {
  code: string;
  name: string;
  type: CompanyLocationType;
  address: string;
  isDefault: boolean;
  active: boolean;
}

/** Stock de un item dentro de una ubicación. */
export interface CompanyLocationStock {
  locationId: string;
  locationCode: string;
  locationName: string;
  itemId: string;
  sku: string;
  name: string;
  stock: number;
  totalStock: number;
}

/** Datos de una transferencia entre ubicaciones. */
export interface CompanyTransferFormValue {
  itemId: string;
  originId: string;
  destinationId: string;
  quantity: number;
}

/** Validación pura de una ubicación; `null` si es válida. */
export function validateCompanyLocation(form: CompanyLocationFormValue): string | null {
  if (!/^[A-Za-z0-9._-]{2,40}$/.test(form.code.trim())) {
    return 'El código debe tener entre 2 y 40 letras, números, punto, guion o guion bajo.';
  }
  if (form.name.trim().length < 2) return 'Escribe el nombre de la ubicación.';
  return null;
}

/** Validación pura de una transferencia; `null` si es válida. */
export function validateCompanyTransfer(form: CompanyTransferFormValue): string | null {
  if (!form.itemId) return 'Selecciona un producto.';
  if (!form.originId || !form.destinationId) return 'Selecciona origen y destino.';
  if (form.originId === form.destinationId) return 'El origen y el destino deben ser distintos.';
  if (!Number.isInteger(form.quantity) || form.quantity < 1) {
    return 'La cantidad debe ser un entero mayor que cero.';
  }
  return null;
}
