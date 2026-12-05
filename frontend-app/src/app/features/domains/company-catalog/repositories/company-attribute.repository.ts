import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CompanyAttributeSchema,
  CompanyAttributeSchemaFormValue,
  CompanyAttributeValues,
} from '../models/company-attribute.model';

/** Contrato HTTP de esquemas de atributos y valores por producto. */
export interface CompanyAttributeRepository {
  listSchemas(): Observable<CompanyAttributeSchema[]>;
  saveSchema(form: CompanyAttributeSchemaFormValue): Observable<CompanyAttributeSchema>;
  saveProductAttributes(productId: string, values: CompanyAttributeValues): Observable<void>;
}

/** Token de inyección del repositorio de atributos. */
export const COMPANY_ATTRIBUTE_REPOSITORY = new InjectionToken<CompanyAttributeRepository>(
  'COMPANY_ATTRIBUTE_REPOSITORY',
);
