import { computed, inject, untracked } from '@angular/core';
import { signalStore, withState, withMethods, withComputed, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, forkJoin, from, of, pipe, Observable, throwError } from 'rxjs';
import { switchMap, tap, catchError, map } from 'rxjs/operators';
import { AuthStore } from '../../../auth/public-api';
import { COMPANY_REPOSITORY } from '../../../company/public-api';
import { CATALOG_PRODUCT_REPOSITORY } from '@domains/catalog/public-api';
import { VERTICAL_PACK_REPOSITORY, type Pack } from '@domains/capabilities/public-api';
import { STORAGE_REPOSITORY } from '../../../storage/public-api';
import {
  CreateStoreProductDraft,
  OfferDraft,
  StoreCompanySetup,
  StoreDraft,
  WIZARD_STEPS,
} from '../../models/store-wizard.model';
import { STORE_REPOSITORY } from '../../repositories/store.repository';
import { CATALOG_REPOSITORY } from '../../repositories/catalog.repository';
import { NotificationService } from '@core/services/notification/notification.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import type { StoreWizardState } from './store-wizard.state';

const LOGO_CONTENT_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

const initialState: StoreWizardState = {
  step: 1,
  loading: false,
  error: null,
  logoError: null,
  store: null,
  catalog: [],
  catalogLoading: false,
  publishedCount: 0,
  verticals: [],
  packs: [],
  regions: [],
  setupLoading: false,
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
  withComputed(({ step, packs, catalog }) => ({
    totalSteps: () => WIZARD_STEPS.length,
    isFirstStep: () => step() === 1,
    isLastStep: () => step() === WIZARD_STEPS.length,
    /** Packs ofrecidos en el alta: excluye presets legacy. */
    availablePacks: computed(() => packs().filter((pack) => pack.config['legacy'] !== true)),
    catalogWithPricing: computed(() =>
      catalog().map((option) => ({
        ...option,
        minimumSalePrice: minimumResalePrice(option.basePrice),
      })),
    ),
  })),
  withMethods(
    (
      store,
      storeRepo = inject(STORE_REPOSITORY),
      catalogRepo = inject(CATALOG_REPOSITORY),
      companyRepo = inject(COMPANY_REPOSITORY),
      verticalPackRepo = inject(VERTICAL_PACK_REPOSITORY),
      catalogProductRepo = inject(CATALOG_PRODUCT_REPOSITORY),
      storageRepo = inject(STORAGE_REPOSITORY),
      authStore = inject(AuthStore),
      notificationService = inject(NotificationService),
    ) => {
      /** Sube y asocia el logo de la empresa recién creada. */
      const uploadCompanyLogo = (companyId: string, file: File): Observable<void> => {
        if (!LOGO_CONTENT_TYPES.has(file.type.toLowerCase())) {
          return throwError(() => new Error('El logo debe ser una imagen PNG, JPG o WebP.'));
        }
        return storageRepo
          .requestUpload({
            name: file.name,
            contentType: file.type,
            sizeBytes: file.size,
            folder: 'empresas',
            isPublic: true,
            description: 'Logo de la empresa',
          })
          .pipe(
            switchMap((upload) =>
              storageRepo
                .uploadToUrl(upload.uploadUrl, upload.headers, file)
                .pipe(map(() => upload.objectId)),
            ),
            switchMap((objectId) => storageRepo.confirm(objectId)),
            switchMap((object) =>
              companyRepo.updateProfile(companyId, { logoObjectId: object.id }),
            ),
            map(() => undefined),
          );
      };

      /**
       * Crea la empresa del empresario y renueva la sesión para que el JWT
       * lleve el `tenant_id` que exige `POST /vendedores/tienda`.
       */
      const setupCompany = (company: StoreCompanySetup): Observable<void> =>
        companyRepo
          .create({
            name: company.name,
            ...(company.businessName?.trim() ? { businessName: company.businessName.trim() } : {}),
            verticalId: company.verticalId,
            packCode: company.packCode,
            packVersion: company.packVersion,
            region: company.region,
            ...(company.logisticsMode ? { logisticsMode: company.logisticsMode } : {}),
            ...(company.type ? { type: company.type } : {}),
          })
          .pipe(
            // La subida y el PATCH del logo exigen el tenant nuevo en el JWT.
            switchMap((created) =>
              from(authStore.refreshTokenOnce()).pipe(map((renewed) => ({ created, renewed }))),
            ),
            switchMap(({ created, renewed }) =>
              renewed
                ? of(created)
                : throwError(
                    () =>
                      new Error(
                        'La empresa se creó, pero la sesión no se pudo renovar. Inicia sesión de nuevo.',
                      ),
                  ),
            ),
            switchMap((created) =>
              company.logoFile
                ? uploadCompanyLogo(created.id, company.logoFile).pipe(
                    catchError((err: Error) => {
                      const message =
                        err.message || 'La empresa se creó, pero el logo no se pudo subir.';
                      patchState(store, { logoError: message });
                      notificationService.showError(
                        `${message} Puedes agregarlo después desde Configuración → Empresa.`,
                      );
                      return of(undefined);
                    }),
                  )
                : of(undefined),
            ),
          );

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

      /** Carga las verticales configurables del backend. */
      const loadVerticals = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { setupLoading: true, error: null })),
          switchMap(() =>
            verticalPackRepo.listVerticals().pipe(
              tap((verticals) =>
                patchState(store, { verticals, setupLoading: false, error: null }),
              ),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar las verticales.';
                patchState(store, { setupLoading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      /** Carga los packs de una vertical y limpia la selección dependiente. */
      const loadPacks = rxMethod<string>(
        pipe(
          tap(() => patchState(store, { setupLoading: true, error: null, regions: [] })),
          switchMap((verticalCode) =>
            verticalPackRepo.listPacks(verticalCode).pipe(
              tap((packs) => patchState(store, { packs, setupLoading: false, error: null })),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar los packs.';
                patchState(store, {
                  loading: false,
                  setupLoading: false,
                  packs: [],
                  error: message,
                });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      );

      /** Carga las regiones tributarias admitidas por el pack elegido. */
      const loadRegions = rxMethod<Pack>(
        pipe(
          tap(() => patchState(store, { setupLoading: true, error: null })),
          switchMap((pack) =>
            verticalPackRepo.listPackRegions(pack.code, pack.version).pipe(
              tap((regions) => patchState(store, { regions, setupLoading: false, error: null })),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar las regiones tributarias.';
                patchState(store, { setupLoading: false, regions: [], error: message });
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
        /** Carga el catálogo vertical → pack → región del onboarding. */
        loadVerticals,
        loadPacks,
        loadRegions,

        /** Avanza al paso de datos de la tienda (p. ej. vendedor ya autenticado). */
        goToStoreStep(): void {
          patchState(store, { step: 2, error: null });
        },

        /**
         * Avanza del paso de cuenta al de tienda cuando ya hay sesión de
         * vendedor; la regla vive en el store, no en el componente (`R-CX-3`).
         */
        startForSeller(isSeller: boolean): void {
          if (isSeller && store.step() === 1) {
            patchState(store, { step: 2, error: null });
          }
        },

        /** Avanza al paso de productos y dispara la carga del catálogo (`R-CX-3`). */
        goToProductsStep(): void {
          patchState(store, { step: 3, error: null });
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

        /** Crea la empresa (si falta) y la tienda, y avanza al paso de productos. */
        createStore: rxMethod<StoreDraft>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null, logoError: null })),
            switchMap((draft) => {
              const needsCompany = !!draft.company && !untracked(() => authStore.user()?.tenantId);
              const company$: Observable<void> =
                needsCompany && draft.company ? setupCompany(draft.company) : of(undefined);

              return company$.pipe(
                switchMap(() =>
                  storeRepo.createStore({ name: draft.name, description: draft.description }),
                ),
                tap((created) => {
                  patchState(store, { store: created, loading: false, step: 3, error: null });
                  notificationService.showSuccess(`Tienda "${created.name}" creada.`);
                  if (draft.loadCatalog !== false) loadCatalog();
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudo crear la tienda.';
                  patchState(store, { loading: false, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              );
            }),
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
                    step: 4,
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
                drafts.map(({ salePrice: _salePrice, ...product }) =>
                  catalogProductRepo.create(product),
                ),
              ).pipe(
                switchMap((products) =>
                  forkJoin(
                    products.map((product, index) =>
                      storeRepo.publishOffer(storeId, {
                        productId: product.id,
                        salePrice: drafts[index].salePrice,
                      }),
                    ),
                  ).pipe(map(() => products.length)),
                ),
                tap((publishedCount) => {
                  patchState(store, {
                    loading: false,
                    publishedCount,
                    step: 4,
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
