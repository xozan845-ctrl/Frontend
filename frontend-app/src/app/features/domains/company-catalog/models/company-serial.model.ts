/** Estado de una unidad serializada. */
export type CompanySerialStatus = 'disponible' | 'reservado' | 'vendido' | 'devuelto' | 'baja';

/** Unidad serializada de un producto. */
export interface CompanySerialUnit {
  id: string;
  companyId: string;
  itemId: string;
  serial: string;
  imei: string;
  locationId: string | null;
  status: CompanySerialStatus;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

/** Datos editables de una unidad serializada. */
export interface CompanySerialUnitFormValue {
  serial: string;
  imei: string;
  locationId: string;
  status: CompanySerialStatus;
}

/** Fila derivada de unidad serializada para la tabla. */
export interface CompanySerialUnitView extends CompanySerialUnit {
  statusLabel: string;
}

/** Validación pura de una unidad serializada; `null` si es válida. */
export function validateCompanySerialUnit(form: CompanySerialUnitFormValue): string | null {
  if (!/^[A-Za-z0-9._-]{2,80}$/.test(form.serial.trim())) {
    return 'El serial debe tener entre 2 y 80 letras, números, punto, guion o guion bajo.';
  }
  if (form.imei.trim() && !/^\d{14,16}$/.test(form.imei.trim())) {
    return 'El IMEI debe tener entre 14 y 16 dígitos.';
  }
  return null;
}

/** Etiqueta legible del estado. */
export function serialStatusLabel(status: CompanySerialStatus): string {
  switch (status) {
    case 'disponible':
      return 'Disponible';
    case 'reservado':
      return 'Reservado';
    case 'vendido':
      return 'Vendido';
    case 'devuelto':
      return 'Devuelto';
    case 'baja':
      return 'Baja';
  }
}
