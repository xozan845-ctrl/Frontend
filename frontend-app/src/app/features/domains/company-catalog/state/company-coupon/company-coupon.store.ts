import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { buildCouponView } from '../../adapters/company-coupon/company-coupon.adapter';
import {
  validateCompanyCoupon,
  type CompanyCouponFormValue,
} from '../../models/company-coupon.model';
import { COMPANY_COUPON_REPOSITORY } from '../../repositories/company-coupon.repository';
import type { CompanyCouponState } from './company-coupon.state';

const initialState: CompanyCouponState = {
  coupons: [],
  loading: false,
  saving: false,
  error: null,
  lastSaved: null,
  lastRemovedId: null,
};

/** Cupones de descuento (`/catalog/cupones`). */
export const CompanyCouponStore = signalStore(
  withState(initialState),
  withComputed(({ coupons }) => ({
    couponCount: computed(() => coupons().length),
    activeCouponCount: computed(() => coupons().filter((coupon) => coupon.active).length),
    hasCoupons: computed(() => coupons().length > 0),
    couponRows: computed(() => coupons().map((coupon) => buildCouponView(coupon))),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_COUPON_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const fail = (message: string) => {
        patchState(store, { loading: false, saving: false, error: message });
        notificationService.showError(message);
      };

      return {
        load: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap(() =>
              repo.list().pipe(
                tap((coupons) => patchState(store, { coupons, loading: false, error: null })),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudieron cargar los cupones.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        create: rxMethod<CompanyCouponFormValue>(
          pipe(
            tap(() => patchState(store, { saving: true, error: null })),
            switchMap((form) => {
              const validationError = validateCompanyCoupon(form);
              if (validationError) {
                fail(validationError);
                return EMPTY;
              }
              return repo.create(form).pipe(
                tap((coupon) => {
                  patchState(store, {
                    coupons: [coupon, ...store.coupons()],
                    saving: false,
                    error: null,
                    lastSaved: coupon,
                  });
                  notificationService.showSuccess(`Cupón "${coupon.code}" creado.`);
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo crear el cupón.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        update: rxMethod<{ id: string; form: CompanyCouponFormValue }>(
          pipe(
            tap(() => patchState(store, { saving: true, error: null })),
            switchMap(({ id, form }) => {
              const validationError = validateCompanyCoupon(form);
              if (validationError) {
                fail(validationError);
                return EMPTY;
              }
              return repo.update(id, form).pipe(
                tap((coupon) => {
                  patchState(store, {
                    coupons: store
                      .coupons()
                      .map((current) => (current.id === id ? coupon : current)),
                    saving: false,
                    error: null,
                    lastSaved: coupon,
                  });
                  notificationService.showSuccess(`Cupón "${coupon.code}" actualizado.`);
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo actualizar el cupón.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        remove: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { saving: true, error: null })),
            switchMap((id) =>
              repo.remove(id).pipe(
                tap(() => {
                  patchState(store, {
                    coupons: store.coupons().filter((coupon) => coupon.id !== id),
                    saving: false,
                    error: null,
                    lastRemovedId: id,
                  });
                  notificationService.showSuccess('Cupón eliminado.');
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo eliminar el cupón.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        acknowledgeSaved(): void {
          patchState(store, { lastSaved: null });
        },

        acknowledgeRemoved(): void {
          patchState(store, { lastRemovedId: null });
        },
      };
    },
  ),
);
