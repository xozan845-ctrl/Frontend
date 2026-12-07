import type { CompanyLocation, CompanyLocationStock } from '../../models/company-location.model';

/** Estado de ubicaciones, stock y transferencias. */
export interface CompanyLocationState {
  locations: CompanyLocation[];
  loading: boolean;
  error: string | null;
  savingLocation: boolean;
  lastLocationSaved: CompanyLocation | null;
  selectedLocationId: string | null;
  stock: CompanyLocationStock[];
  stockLoading: boolean;
  stockError: string | null;
  savingStock: boolean;
  lastStockSaved: CompanyLocationStock | null;
  transferring: boolean;
  transferError: string | null;
  transferSaved: boolean;
}
