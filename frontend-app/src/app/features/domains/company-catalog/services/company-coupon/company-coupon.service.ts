import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptCouponFromBackend,
  adaptCouponsFromBackend,
  couponToPayload,
} from '../../adapters/company-coupon/company-coupon.adapter';
import type { CompanyCoupon, CompanyCouponFormValue } from '../../models/company-coupon.model';
import type { CompanyCouponRepository } from '../../repositories/company-coupon.repository';

/** Adaptador HTTP de cupones (`/catalog/cupones`). */
@Injectable({ providedIn: 'root' })
export class CompanyCouponService implements CompanyCouponRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = environment.apiConfig.endpoints.catalogCoupons;

  list(): Observable<CompanyCoupon[]> {
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptCouponsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los cupones.')),
    );
  }

  create(form: CompanyCouponFormValue): Observable<CompanyCoupon> {
    return this.http
      .post<unknown>(`${environment.apiUrl}${this.endpoint}`, couponToPayload(form))
      .pipe(
        map((response) => this.requireCoupon(response)),
        catchError((error) => this.fail(error, 'No se pudo crear el cupón.')),
      );
  }

  update(id: string, form: CompanyCouponFormValue): Observable<CompanyCoupon> {
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}`,
        couponToPayload(form),
      )
      .pipe(
        map((response) => this.requireCoupon(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el cupón.')),
      );
  }

  remove(id: string): Observable<void> {
    return this.http
      .delete<void>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el cupón.')));
  }

  private requireCoupon(response: unknown): CompanyCoupon {
    const coupon = adaptCouponFromBackend(response);
    if (!coupon) throw new Error('No se pudo interpretar el cupón.');
    return coupon;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
