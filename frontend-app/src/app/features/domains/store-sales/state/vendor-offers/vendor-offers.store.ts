import { withContextIsolation } from '@core/services/context-isolation/context-isolation.functions';
import { computed, inject, untracked } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, firstValueFrom, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import { CATALOG_PRODUCT_REPOSITORY, type CatalogProduct } from '@domains/catalog/public-api';
import { UpdateOfferPriceData } from '../../models/vendor-offer.model';
import { VENDOR_OFFER_REPOSITORY } from '../../repositories/vendor-offer.repository';
import type { VendorOffersState } from '../vendor.state';

const initialState: VendorOffersState = {
  offers: [],
  products: [],
  total: 0,
  page: 1,
  limit: 20,
  pages: 1,
  loading: false,
  loadingProducts: false,
  publishing: false,
  savingId: null,
  error: null,
};

/**
 * Ofertas del vendedor (ADR-29): lista paginada desde
 * `GET /vendedores/me/ofertas` y edición del precio de reventa con
 * `PATCH /vendedores/productos/:id`. La página solo consume este store.
 */
export const VendorOffersStore = signalStore(
  withState(initialState),
  withContextIsolation(),
  withComputed(({ page, pages, offers, products }) => ({
    isFirstPage: () => page() <= 1,
    isLastPage: () => page() >= pages(),
    hasOffers: () => offers().length > 0,
    offersWithPricing: computed(() =>
      offers().map((offer) => ({
        ...offer,
        minimumSalePrice: minimumResalePrice(offer.basePrice),
      })),
    ),
    /** Productos del catálogo con stock disponible para publicar una oferta. */
    publishableProducts: computed<CatalogProduct[]>(() =>
      products().filter((product) => product.stock > 0 && product.status !== 'agotado'),
    ),
  })),
  withMethods(
    (
      store,
      offerRepo = inject(VENDOR_OFFER_REPOSITORY),
      catalogRepo = inject(CATALOG_PRODUCT_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const loadProducts = async (): Promise<void> => {
        patchState(store, { loadingProducts: true });
        try {
          const page = await firstValueFrom(catalogRepo.list({ limit: 100, status: 'disponible' }));
          patchState(store, {
            products: page.items,
            loadingProducts: false,
          });
        } catch (error) {
          const message =
            (error as Error)?.message || 'No se pudo cargar el catálogo para publicar ofertas.';
          patchState(store, { loadingProducts: false, error: message });
          notificationService.showError(message);
        }
      };
      const loadPage = rxMethod<number>(
        pipe(
          tap((page) => patchState(store, { loading: true, error: null, page })),
          switchMap((page) =>
            offerRepo
              .listOffers(
                page,
                untracked(() => store.limit()),
              )
              .pipe(
                tap((result) =>
                  patchState(store, {
                    offers: result.items,
                    total: result.total,
                    page: result.page,
                    limit: result.limit,
                    pages: result.pages,
                    loading: false,
                    error: null,
                  }),
                ),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudieron cargar tus ofertas.';
                  patchState(store, { loading: false, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
          ),
        ),
      );

      return {
        /** Carga una página (1-based). */
        loadPage,

        /** Carga los productos del catálogo disponibles para publicar. */
        loadProducts,

        /** Recarga la página actual y el catálogo (reintento o tras publicar). */
        refresh(): void {
          loadPage(untracked(() => store.page()));
          void loadProducts();
        },

        /** Publica una oferta del catálogo en la tienda asignada. */
        async publish(itemId: string, salePrice: number, currency = 'NIO'): Promise<boolean> {
          patchState(store, { publishing: true, error: null });
          try {
            const created = await firstValueFrom(
              offerRepo.publishOffer({ itemId, salePrice, currency }),
            );
            patchState(store, {
              offers: [created, ...untracked(() => store.offers())],
              total: untracked(() => store.total()) + 1,
              publishing: false,
              error: null,
            });
            notificationService.showSuccess('Oferta publicada.');
            return true;
          } catch (error) {
            const message = (error as Error)?.message || 'No se pudo publicar la oferta.';
            patchState(store, { publishing: false, error: message });
            notificationService.showError(message);
            return false;
          }
        },

        /** Cambia el precio de reventa de una oferta y actualiza la fila en memoria. */
        updatePrice: rxMethod<UpdateOfferPriceData>(
          pipe(
            tap(({ offerId }) => patchState(store, { savingId: offerId, error: null })),
            switchMap(({ offerId, salePrice, participacionEmpresaPorcentaje }) =>
              offerRepo.updatePrice(offerId, salePrice, participacionEmpresaPorcentaje).pipe(
                tap((updated) => {
                  patchState(store, {
                    offers: untracked(() => store.offers()).map((offer) =>
                      offer.id === updated.id ? updated : offer,
                    ),
                    savingId: null,
                    error: null,
                  });
                  notificationService.showSuccess('Precio de reventa actualizado.');
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudo actualizar el precio de reventa.';
                  patchState(store, { savingId: null, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        /** Limpia el error visible. */
        clearError(): void {
          patchState(store, { error: null });
        },

        /** Reinicia el estado al salir de la pantalla. */
        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
