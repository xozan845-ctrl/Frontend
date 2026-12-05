import type { CompanySerialUnit } from '../../models/company-serial.model';

/** Estado de unidades serializadas del producto seleccionado. */
export interface CompanySerialState {
  selectedProductId: string | null;
  units: CompanySerialUnit[];
  loading: boolean;
  error: string | null;
  saving: boolean;
  lastSaved: CompanySerialUnit | null;
  serializationEnabled: boolean;
  savingSerialization: boolean;
}
