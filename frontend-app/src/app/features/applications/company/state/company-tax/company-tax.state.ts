import type { TaxDeclaration, TaxJurisdiction, TaxRate } from '../../models/company-tax.model';

export interface TaxState {
  jurisdictions: TaxJurisdiction[];
  declarations: TaxDeclaration[];
  rates: TaxRate[];
  selectedJurisdiction: string;
  loading: boolean;
  saving: boolean;
  error: string | null;
}
