import { computed, inject } from '@angular/core';
import { patchState, signalStore, withState, withComputed, withMethods } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import {
  EMPTY,
  Subject,
  catchError,
  defer,
  from,
  pipe,
  switchMap,
  exhaustMap,
  takeUntil,
  tap,
} from 'rxjs';
import { AuthStore } from '@domains/session/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { BUSINESS_CATALOG_REPOSITORY } from '../../repositories/business-catalog.repository';
import { BUSINESS_REPOSITORY } from '../../repositories/business.repository';
import type { BusinessSetupDraft } from '../../models/business-setup.model';
import type { BusinessSetupState } from './business-setup.state';
const initialState: BusinessSetupState = {
  verticals: [],
  packs: [],
  selectedPack: null,
  loading: false,
  saving: false,
  error: null,
  created: false,
};
export const BusinessSetupStore = /* @__PURE__ */ signalStore(
  /* @__PURE__ */ withState(initialState),
  /* @__PURE__ */ withComputed((store) => ({
    regions: computed(() => store.selectedPack()?.regions ?? []),
  })),
  /* @__PURE__ */ withMethods(
    (
      store,
      catalog = inject(BUSINESS_CATALOG_REPOSITORY),
      businesses = inject(BUSINESS_REPOSITORY),
      auth = inject(AuthStore),
      notifications = inject(NotificationService),
    ) => {
      const verticalChanges = new Subject<void>();
      const fail = (error: unknown) => {
        const message =
          error instanceof Error ? error.message : 'No se pudo completar la operación.';
        patchState(store, { error: message, loading: false, saving: false });
        notifications.showError(message);
        return EMPTY;
      };
      return {
        loadVerticals: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap(() =>
              catalog.loadVerticals().pipe(
                tap((verticals) => patchState(store, { verticals, loading: false })),
                catchError(fail),
              ),
            ),
          ),
        ),
        selectVertical: rxMethod<string>(
          pipe(
            tap(() => {
              verticalChanges.next();
              patchState(store, { packs: [], selectedPack: null, loading: true, error: null });
            }),
            switchMap((id) =>
              id
                ? catalog.loadPacks(id).pipe(
                    tap((packs) => {
                      if (packs.some((pack) => pack.verticalId !== id))
                        throw new Error(
                          'El catálogo de packs no corresponde a la vertical seleccionada.',
                        );
                      patchState(store, { packs, loading: false });
                    }),
                    catchError(fail),
                  )
                : defer(() => {
                    patchState(store, { loading: false });
                    return EMPTY;
                  }),
            ),
          ),
        ),
        selectPack: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { selectedPack: null, loading: true, error: null })),
            switchMap((key) => {
              const pack = store.packs().find((pack) => `${pack.code}@${pack.version}` === key);
              return pack
                ? catalog.loadPack(pack.code, pack.version).pipe(
                    takeUntil(verticalChanges),
                    tap((selectedPack) => {
                      if (
                        selectedPack.code !== pack.code ||
                        selectedPack.version !== pack.version ||
                        selectedPack.verticalId !== pack.verticalId
                      )
                        throw new Error('El detalle del pack no corresponde a la selección.');
                      patchState(store, { selectedPack, loading: false });
                    }),
                    catchError(fail),
                  )
                : defer(() => {
                    patchState(store, { loading: false });
                    return EMPTY;
                  });
            }),
          ),
        ),
        submit: rxMethod<BusinessSetupDraft>(
          pipe(
            exhaustMap((draft) =>
              defer(() => {
                const pack = store.selectedPack();
                if (!auth.isAuthenticated() || !pack || !draft.name.trim())
                  throw new Error('Inicia sesión y elige un pack válido.');
                patchState(store, { saving: true, error: null, created: false });
                if (draft.mode === 'business') {
                  const companyId = auth.user()?.tenantId;
                  if (!companyId) throw new Error('La sesión no tiene una empresa activa.');
                  return businesses
                    .createBusiness(companyId, {
                      code: draft.code,
                      name: draft.name,
                      verticalId: pack.verticalId,
                      packCode: pack.code,
                      packVersion: pack.version,
                    })
                    .pipe(
                      tap(() => {
                        patchState(store, { created: true, saving: false });
                        notifications.showSuccess(
                          'Negocio creado. Puedes seleccionarlo en tu contexto.',
                        );
                      }),
                    );
                }
                if (!pack.regions.includes(draft.regionCode))
                  throw new Error('Selecciona una región admitida por el pack.');
                return catalog
                  .createCompany({
                    name: draft.name,
                    slug: draft.slug,
                    verticalId: pack.verticalId,
                    packCode: pack.code,
                    packVersion: pack.version,
                    regionCode: draft.regionCode,
                  })
                  .pipe(
                    switchMap((company) =>
                      from(auth.refreshTokenOnce()).pipe(
                        tap((renewed) => {
                          if (!renewed || auth.user()?.tenantId !== company.id)
                            throw new Error(
                              'Empresa creada. Vuelve a iniciar sesión para activar su contexto.',
                            );
                          patchState(store, { created: true, saving: false });
                          notifications.showSuccess('Empresa y negocio principal creados.');
                        }),
                      ),
                    ),
                  );
              }).pipe(catchError(fail)),
            ),
          ),
        ),
      };
    },
  ),
);
