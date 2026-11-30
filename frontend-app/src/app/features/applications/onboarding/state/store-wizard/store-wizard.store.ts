import { inject, untracked } from '@angular/core';
import { withContextIsolation } from '@core/services/context-isolation/context-isolation.functions';
import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, forkJoin, of, pipe, Observable, defer } from 'rxjs';
import { switchMap, exhaustMap, tap, catchError, map } from 'rxjs/operators';
import { AuthStore } from '../../../auth/public-api';
import { CATALOG_PRODUCT_REPOSITORY } from '@domains/catalog/public-api';
import {
  CreateStoreProductDraft,
  OfferDraft,
  StoreDraft,
  WIZARD_STEPS,
} from '../../models/store-wizard.model';
import { STORE_REPOSITORY } from '../../repositories/store.repository';
import { CATALOG_REPOSITORY } from '../../repositories/catalog.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import type { StoreWizardState } from './store-wizard.state';

const initialState: StoreWizardState = {
  step: 1,
  loading: false,
  error: null,
  store: null,
  catalog: [],
  catalogLoading: false,
  publishedCount: 0,
};

/**
 * Estado del asistente de creación de tienda (R-AR-5). Es un store **de feature**
 * (no `root`): se provee en la ruta para que cada visita empiece limpia.
 * Las operaciones de aplicación son métodos con nombre de dominio (`R-CX-5`) y
 * hablan con la infraestructura por puertos separados (`R-SO-4`); el HTTP se
 * orquesta con `rxMethod` y se libera con el store (`R-ST-5`, `R-AR-10`).
 */
export const StoreWizardStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed(({ step }) => ({
    totalSteps: () => WIZARD_STEPS.length,
    isFirstStep: () => step() === 1,
    isLastStep: () => step() === WIZARD_STEPS.length,
  })),
  withMethods(
    (
      store,
      storeRepo = inject(STORE_REPOSITORY),
      catalogRepo = inject(CATALOG_REPOSITORY),
      catalogProductRepo = inject(CATALOG_PRODUCT_REPOSITORY),
      authStore = inject(AuthStore),
      notificationService = inject(NotificationService),
    ) => {
      const loadCatalog = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { catalogLoading: true, error: null })),
          switchMap(() =>
            catalogRepo.listCatalog().pipe(
              tap((catalog) => patchState(store, { catalog, catalogLoading: false })),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo cargar el catálogo.';
                patchState(store, { catalogLoading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      return {
        /** (Re)carga el catálogo global para ofertar productos. */
        loadCatalog,

        /** Avanza al paso de datos de la tienda (p. ej. vendedor ya autenticado). */
        goToStoreStep(): void {
          patchState(store, { step: 1, error: null });
        },

        /** Avanza al paso de productos y dispara la carga del catálogo (`R-CX-3`). */
        goToProductsStep(): void {
          patchState(store, { step: 2, error: null });
          loadCatalog();
        },

        /** Retrocede un paso del asistente. */
        goBack(): void {
          patchState(store, { step: Math.max(store.step() - 1, 1), error: null });
        },

        /** Reinicia el asistente a su estado inicial. */
        reset(): void {
          patchState(store, initialState);
        },

        /** Crea solo la tienda del negocio activo, y avanza al paso de productos. */
        createStore: rxMethod<StoreDraft>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            exhaustMap((draft) =>
              defer(() => {
                const user = authStore.user();
                if (!user?.tenantId || !user.businessId)
                  throw new Error('Selecciona un negocio autorizado antes de crear la tienda.');
                return storeRepo.createStore({ name: draft.name, description: draft.description });
              }).pipe(
                tap((created) => {
                  patchState(store, { store: created, loading: false, step: 2, error: null });
                  notificationService.showSuccess(`Tienda "${created.name}" creada.`);
                  loadCatalog();
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudo crear la tienda.';
                  patchState(store, { loading: false, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        /** Publica las ofertas elegidas y avanza a "Listo". */
        publishOffers: rxMethod<OfferDraft[]>(
          pipe(
            tap((offers) => patchState(store, { loading: offers.length > 0, error: null })),
            switchMap((offers) => {
              const storeId = untracked(() => store.store())?.id;
              if (offers.length > 0 && !storeId) {
                const message = 'Primero crea tu tienda.';
                patchState(store, { loading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }

              const source$: Observable<unknown> =
                offers.length === 0
                  ? of<unknown>(null)
                  : forkJoin(offers.map((offer) => storeRepo.publishOffer(storeId!, offer)));
              return source$.pipe(
                tap(() => {
                  patchState(store, {
                    loading: false,
                    publishedCount: offers.length,
                    step: 3,
                    error: null,
                  });
                  if (offers.length > 0) {
                    notificationService.showSuccess(`${offers.length} producto(s) publicado(s).`);
                  }
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudieron publicar los productos.';
                  patchState(store, { loading: false, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        /** Crea productos maestros y los publica como ofertas de la tienda. */
        createAndPublishProducts: rxMethod<CreateStoreProductDraft[]>(
          pipe(
            tap((products) => patchState(store, { loading: products.length > 0, error: null })),
            switchMap((drafts) => {
              const storeId = untracked(() => store.store())?.id;
              if (drafts.length === 0) {
                patchState(store, { loading: false, error: 'Agrega al menos un producto.' });
                return EMPTY;
              }
              if (!storeId) {
                const message = 'Primero crea tu tienda.';
                patchState(store, { loading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }

              return forkJoin(
                drafts.map(({ margin: _margin, ...product }) => catalogProductRepo.create(product)),
              ).pipe(
                switchMap((products) =>
                  forkJoin(
                    products.map((product, index) =>
                      storeRepo.publishOffer(storeId, {
                        productId: product.id,
                        margin: drafts[index].margin,
                      }),
                    ),
                  ).pipe(map(() => products.length)),
                ),
                tap((publishedCount) => {
                  patchState(store, {
                    loading: false,
                    publishedCount,
                    step: 3,
                    error: null,
                  });
                  notificationService.showSuccess(
                    `${publishedCount} producto(s) creado(s) y publicado(s).`,
                  );
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudieron crear los productos.';
                  patchState(store, { loading: false, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              );
            }),
          ),
        ),
      };
    },
  ),
);
