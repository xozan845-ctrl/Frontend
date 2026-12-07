import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CompanyLocation,
  CompanyLocationFormValue,
  CompanyLocationStock,
  CompanyTransferFormValue,
} from '../models/company-location.model';

/** Contrato HTTP de ubicaciones, stock y transferencias. */
export interface CompanyLocationRepository {
  list(): Observable<CompanyLocation[]>;
  create(form: CompanyLocationFormValue): Observable<CompanyLocation>;
  update(id: string, form: CompanyLocationFormValue): Observable<CompanyLocation>;
  stockByLocation(locationId: string): Observable<CompanyLocationStock[]>;
  stockByItem(itemId: string): Observable<CompanyLocationStock[]>;
  setStock(locationId: string, itemId: string, stock: number): Observable<CompanyLocationStock>;
  transfer(form: CompanyTransferFormValue): Observable<void>;
}

/** Token de inyección del repositorio de ubicaciones. */
export const COMPANY_LOCATION_REPOSITORY = new InjectionToken<CompanyLocationRepository>(
  'COMPANY_LOCATION_REPOSITORY',
);
