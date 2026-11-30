import { inject } from '@angular/core';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe, switchMap, tap, catchError } from 'rxjs';
import { AuthStore } from '@domains/session/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { withContextIsolation } from '@core/services/context-isolation/context-isolation.functions';
import { BUSINESS_REPOSITORY } from '../../repositories/business.repository';
import type { Business } from '../../models/business.model';
const initialState = { items: [] as Business[], loading: false, error: null as string | null };
export const BusinessManagementStore = /* @__PURE__ */ signalStore(
  /* @__PURE__ */ withState(initialState),
  withContextIsolation(),
  /* @__PURE__ */ withMethods(
    (
      store,
      repository = inject(BUSINESS_REPOSITORY),
      auth = inject(AuthStore),
      notifications = inject(NotificationService),
    ) => ({
      loadBusinesses: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { items: [], loading: true, error: null })),
          switchMap(() => {
            const companyId = auth.user()?.tenantId;
            if (!companyId) {
              patchState(store, {
                loading: false,
                error: 'La sesión no tiene una empresa activa.',
              });
              return EMPTY;
            }
            return repository.loadCompanyBusinesses(companyId).pipe(
              tap((items) => {
                if (auth.user()?.tenantId !== companyId) return;
                if (items.some((item) => item.companyId !== companyId))
                  throw new Error('El listado contiene negocios de otra empresa.');
                patchState(store, { items, loading: false });
              }),
              catchError((error: Error) => {
                patchState(store, { loading: false, error: error.message });
                notifications.showError(error.message);
                return EMPTY;
              }),
            );
          }),
        ),
      ),
    }),
  ),
);
