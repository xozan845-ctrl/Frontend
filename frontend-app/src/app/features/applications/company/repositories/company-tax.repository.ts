import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { TaxDeclaration, TaxJurisdiction, TaxRate } from '../models/company-tax.model';

/** Contrato HTTP de impuestos (`/finanzas/jurisdicciones` y `/finanzas/declaraciones`). */
export interface TaxRepository {
  listJurisdictions(): Observable<TaxJurisdiction[]>;
  updateJurisdiction(
    code: string,
    payload: { name: string; active: boolean; vatRate: number; incomeTaxRate: number },
  ): Observable<TaxJurisdiction>;
  listRates(code: string): Observable<TaxRate[]>;
  saveRates(code: string, rates: readonly TaxRate[]): Observable<TaxRate[]>;
  listDeclarations(): Observable<TaxDeclaration[]>;
  generateDeclarations(): Observable<TaxDeclaration[]>;
  presentDeclaration(id: string): Observable<TaxDeclaration>;
  payDeclaration(id: string): Observable<TaxDeclaration>;
}

/** Token de inyección del repositorio de impuestos. */
export const TAX_REPOSITORY = new InjectionToken<TaxRepository>('TAX_REPOSITORY');
