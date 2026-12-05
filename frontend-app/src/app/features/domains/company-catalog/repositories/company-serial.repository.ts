import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CompanySerialUnit, CompanySerialUnitFormValue } from '../models/company-serial.model';

/** Contrato HTTP de unidades serializadas. */
export interface CompanySerialRepository {
  list(itemId: string): Observable<CompanySerialUnit[]>;
  create(itemId: string, form: CompanySerialUnitFormValue): Observable<CompanySerialUnit>;
  update(unitId: string, form: CompanySerialUnitFormValue): Observable<CompanySerialUnit>;
  setSerialization(itemId: string, active: boolean): Observable<boolean>;
}

/** Token de inyección del repositorio de series. */
export const COMPANY_SERIAL_REPOSITORY = new InjectionToken<CompanySerialRepository>(
  'COMPANY_SERIAL_REPOSITORY',
);
