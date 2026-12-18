import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import { CATALOG_PRODUCT_REPOSITORY, type CatalogProduct } from '@domains/catalog/public-api';
import { VENDOR_OFFER_REPOSITORY, type VendorOffer } from '@domains/store-sales/public-api';
import type { StoreInventoryState } from './store-inventory.state';

const initialState: StoreInventoryState = {
  offers: [],
  products: [],
  loading: false,
  saving: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/** Inventario y ofertas de la tienda del vendedor (ADR-27/7). */
export const StoreInventoryStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    pricedOffers: computed(() => store.offers().filter((offer) => offer.salePrice > 0)),
    offersWithPricing: computed(() =>
      store.offers().map((offer) => ({
        ...offer,
        minimumSalePrice: minimumResalePrice(offer.basePrice),
      })),
    ),
    totalStock: computed(() => store.offers().reduce((sum, offer) => sum + offer.stock, 0)),
    activeOffers: computed(
      () => store.offers().filter((offer) => offer.status === 'activa').length,
    ),
  })),
  withMethods(
    (
      store,
      offersRepo = inject(VENDOR_OFFER_REPOSITORY),
      catalogRepo = inject(CATALOG_PRODUCT_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        try {
          const [page, catalog] = await Promise.all([
            firstValueFrom(offersRepo.listOffers(1, 100)),
            firstValueFrom(catalogRepo.list({ limit: 100, status: 'disponible' })),
          ]);
          patchState(store, {
            offers: page.items,
            products: catalog.items,
            loading: false,
            error: null,
          });
        } catch (error) {
          const message = describeError(error, 'No se pudo cargar el inventario.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
        }
      },

      async publish(itemId: string, salePrice: number, currency = 'NIO'): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          const offer = await firstValueFrom(
            offersRepo.publishOffer({ itemId, salePrice, currency }),
          );
          patchState(store, {
            offers: [offer, ...store.offers()],
            saving: false,
            error: null,
          });
          notificationService.showSuccess('Oferta publicada.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudo publicar la oferta.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return false;
        }
      },

      async updatePrice(offerId: string, salePrice: number): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          const offer = await firstValueFrom(offersRepo.updatePrice(offerId, salePrice));
          patchState(store, {
            offers: store.offers().map((item) => (item.id === offerId ? offer : item)),
            saving: false,
            error: null,
          });
          notificationService.showSuccess('Precio de reventa actualizado.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar el precio de reventa.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return false;
        }
      },
    }),
  ),
);

export type { CatalogProduct, VendorOffer };
