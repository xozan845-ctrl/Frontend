import type {
  CompanyAttributeSchema,
  CompanyAttributeValues,
} from '../../models/company-attribute.model';

/** Estado de esquemas de atributos y valores del producto seleccionado. */
export interface CompanyAttributeState {
  schemas: CompanyAttributeSchema[];
  loading: boolean;
  error: string | null;
  savingSchema: boolean;
  lastSchemaSaved: CompanyAttributeSchema | null;
  selectedProductId: string | null;
  selectedSchema: CompanyAttributeSchema | null;
  values: CompanyAttributeValues;
  savingValues: boolean;
  valuesError: string | null;
  valuesSaved: boolean;
}
