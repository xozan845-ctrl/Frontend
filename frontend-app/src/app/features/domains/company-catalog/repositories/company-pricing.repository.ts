import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  CompanyPriceItem,
  CompanyPriceItemFormValue,
  CompanyPriceList,
  CompanyPriceListFormValue,
} from '../models/company-pricing.model';

/** Contrato HTTP de listas de precio de la empresa. */
export interface CompanyPricingRepository {
  listPriceLists(): Observable<CompanyPriceList[]>;
  createPriceList(form: CompanyPriceListFormValue): Observable<CompanyPriceList>;
  updatePriceList(id: string, form: CompanyPriceListFormValue): Observable<CompanyPriceList>;
  listPrices(listId: string): Observable<CompanyPriceItem[]>;
  createPrice(listId: string, form: CompanyPriceItemFormValue): Observable<CompanyPriceItem>;
  updatePrice(
    listId: string,
    priceId: string,
    form: CompanyPriceItemFormValue,
  ): Observable<CompanyPriceItem>;
  deletePrice(listId: string, priceId: string): Observable<void>;
}

/** Token de inyección del repositorio de precios. */
export const COMPANY_PRICING_REPOSITORY = new InjectionToken<CompanyPricingRepository>(
  'COMPANY_PRICING_REPOSITORY',
);
