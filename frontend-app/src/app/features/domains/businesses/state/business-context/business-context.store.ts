import { computed, effect, inject, untracked } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import {
  EMPTY,
  Subject,
  firstValueFrom,
  take,
  timeout,
  catchError,
  concatMap,
  defer,
  pipe,
  switchMap,
  tap,
} from 'rxjs';
import { AuthStore } from '@domains/session/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { BUSINESS_REPOSITORY } from '../../repositories/business.repository';
import { ContextIsolationService } from '@core/services/context-isolation/context-isolation.service';
import type { Business } from '../../models/business.model';
import type { BusinessContextState } from './business-context.state';

const initialState: BusinessContextState = {
  availableBusinesses: [],
  activeBusiness: null,
  manifest: null,
  loading: false,
  selecting: false,
  error: null,
};

/** El servidor autoriza el cambio; una selección local jamás instala contexto. */
export const BusinessContextStore = /* @__PURE__ */ signalStore(
  { providedIn: 'root' },
  /* @__PURE__ */ withState(initialState),
  /* @__PURE__ */ withComputed((store) => ({
    ready: computed(
      () =>
        !!store.activeBusiness() && !!store.manifest() && !store.loading() && !store.selecting(),
    ),
    needsSelection: computed(
      () => !store.activeBusiness() && store.availableBusinesses().length > 1,
    ),
    contextKey: computed(() => {
      const business = store.activeBusiness();
      return business ? `${business.companyId}:${business.id}` : null;
    }),
  })),
  /* @__PURE__ */ withMethods(
    (
      store,
      repository = inject(BUSINESS_REPOSITORY),
      auth = inject(AuthStore),
      notifications = inject(NotificationService),
      isolation = inject(ContextIsolationService),
    ) => {
      const settled = new Subject<void>();
      const fail = (error: unknown) => {
        const message = error instanceof Error ? error.message : 'No se pudo resolver el negocio.';
        patchState(store, { loading: false, selecting: false, manifest: null, error: message });
        notifications.showError(message);
        isolation.endTransition();
        settled.next();
        return EMPTY;
      };
      const loadManifest = rxMethod<Business | null>(
        pipe(
          tap(() => patchState(store, { manifest: null })),
          switchMap((business) => {
            if (!business) return EMPTY;
            patchState(store, { loading: true, error: null });
            const userId = auth.user()?.id;
            return repository.loadManifest(business.companyId, business.id).pipe(
              tap((manifest) => {
                if (
                  auth.user()?.id !== userId ||
                  auth.user()?.businessId !== business.id ||
                  auth.user()?.tenantId !== business.companyId
                )
                  return;
                if (
                  manifest.companyId !== business.companyId ||
                  manifest.businessId !== business.id ||
                  manifest.verticalId !== business.verticalId ||
                  manifest.pack?.code !== business.pack?.code ||
                  manifest.pack?.version !== business.pack?.version
                ) {
                  throw new Error(
                    'El manifiesto no corresponde al negocio y pack activos. Vuelve a cargar o contacta soporte.',
                  );
                }
                patchState(store, {
                  activeBusiness: business,
                  manifest,
                  loading: false,
                  error: null,
                });
                settled.next();
              }),
              catchError(fail),
            );
          }),
        ),
      );
      // Las rotaciones se serializan: cancelar un POST puede consumir el refresh
      // en servidor y perder su reemplazo. Solo las lecturas usan switchMap.
      const selectBusiness = rxMethod<string>(
        pipe(
          concatMap((businessId) =>
            defer(() => {
              const user = auth.user();
              const refresh = auth.refreshToken();
              const business = store
                .availableBusinesses()
                .find(
                  (candidate) =>
                    candidate.id === businessId &&
                    candidate.companyId === user?.tenantId &&
                    candidate.status === 'activo',
                );
              if (!business || !refresh || !user)
                return fail(new Error('No puedes seleccionar ese negocio con esta sesión.'));
              loadManifest(null);
              isolation.beginTransition();
              patchState(store, {
                activeBusiness: null,
                selecting: true,
                loading: true,
                error: null,
              });
              return repository.selectBusiness(refresh, businessId).pipe(
                tap((session) => {
                  if (auth.user()?.id !== user.id || auth.refreshToken() !== refresh) {
                    patchState(store, {
                      activeBusiness: null,
                      manifest: null,
                      selecting: false,
                      loading: false,
                    });
                    isolation.endTransition();
                    settled.next();
                    return;
                  }
                  if (
                    session.user.id !== user.id ||
                    session.user.tenantId !== business.companyId ||
                    session.user.businessId !== businessId ||
                    !session.token ||
                    !session.refreshToken
                  ) {
                    throw new Error(
                      'El servidor devolvió un contexto de sesión diferente al solicitado.',
                    );
                  }
                  auth.setSession(session);
                  patchState(store, { activeBusiness: business, selecting: false });
                  loadManifest(business);
                }),
                catchError(fail),
              );
            }),
          ),
        ),
      );
      const loadBusinesses = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null, manifest: null })),
          switchMap(() => {
            const user = auth.user();
            if (!user?.tenantId) {
              patchState(store, initialState);
              settled.next();
              return EMPTY;
            }
            return repository.loadAvailableBusinesses().pipe(
              tap((businesses) => {
                if (auth.user()?.id !== user.id || auth.user()?.tenantId !== user.tenantId) return;
                if (
                  businesses.some(
                    (business) =>
                      business.companyId !== user.tenantId || business.status !== 'activo',
                  )
                )
                  throw new Error('El listado contiene negocios fuera del contexto autorizado.');
                patchState(store, {
                  availableBusinesses: businesses,
                  activeBusiness: null,
                  loading: false,
                });
                const active = businesses.find((business) => business.id === user.businessId);
                if (active) {
                  patchState(store, { activeBusiness: active });
                  loadManifest(active);
                } else if (user.businessId)
                  throw new Error('El negocio activo ya no está disponible para esta sesión.');
                else if (businesses.length === 1) selectBusiness(businesses[0].id);
                else settled.next();
              }),
              catchError(fail),
            );
          }),
        ),
      );
      return {
        loadBusinesses,
        async ensureContext(): Promise<boolean> {
          if (
            store.ready() &&
            store.activeBusiness()?.id === auth.user()?.businessId &&
            store.activeBusiness()?.companyId === auth.user()?.tenantId
          )
            return true;
          const result = firstValueFrom(settled.pipe(take(1), timeout({ first: 20000 })))
            .then(() => store.ready())
            .catch(() => false);
          loadBusinesses();
          return result;
        },
        selectBusiness,
        reloadManifest() {
          loadManifest(store.activeBusiness());
        },
        reset() {
          loadManifest(null);
          patchState(store, initialState);
          settled.next();
        },
      };
    },
  ),
  /* @__PURE__ */ withHooks({
    onInit(store) {
      const auth = inject(AuthStore);
      let previousUser: string | number | null = null;
      let previousCompany: string | undefined;
      let previousBusiness: string | undefined;
      let previousPermissions: string | undefined;
      effect(() => {
        const user = auth.user();
        const permissions = JSON.stringify(user?.permissions);
        untracked(() => {
          if (!user) store.reset();
          else if (
            previousUser !== null &&
            (previousUser !== user.id ||
              previousCompany !== user.tenantId ||
              previousPermissions !== permissions ||
              (previousBusiness !== user.businessId &&
                store.activeBusiness()?.id !== user.businessId))
          ) {
            store.reset();
            if (user.tenantId) store.loadBusinesses();
          }
        });
        previousUser = user?.id ?? null;
        previousCompany = user?.tenantId;
        previousBusiness = user?.businessId;
        previousPermissions = permissions;
      });
    },
  }),
);
