import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CompanyCoupon, CompanyCouponFormValue } from '../models/company-coupon.model';

/** Contrato HTTP de cupones de la empresa. */
export interface CompanyCouponRepository {
  list(): Observable<CompanyCoupon[]>;
  create(form: CompanyCouponFormValue): Observable<CompanyCoupon>;
  update(id: string, form: CompanyCouponFormValue): Observable<CompanyCoupon>;
  remove(id: string): Observable<void>;
}

/** Token de inyección del repositorio de cupones. */
export const COMPANY_COUPON_REPOSITORY = new InjectionToken<CompanyCouponRepository>(
  'COMPANY_COUPON_REPOSITORY',
);
