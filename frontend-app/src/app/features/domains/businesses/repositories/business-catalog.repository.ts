import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  BusinessVertical,
  BusinessPack,
  CreateCompanyBusiness,
} from '../models/business-setup.model';
export interface BusinessCatalogRepository {
  loadVerticals(): Observable<BusinessVertical[]>;
  loadPacks(verticalId: string): Observable<BusinessPack[]>;
  loadPack(code: string, version: number): Observable<BusinessPack>;
  createCompany(draft: CreateCompanyBusiness): Observable<{ id: string }>;
}
export const BUSINESS_CATALOG_REPOSITORY = new InjectionToken<BusinessCatalogRepository>(
  'BusinessCatalogRepository',
);
