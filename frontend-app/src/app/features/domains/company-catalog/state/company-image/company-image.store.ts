import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import type { CatalogProduct } from '../../../catalog/public-api';
import { COMPANY_IMAGE_REPOSITORY } from '../../repositories/company-image.repository';
import type { CompanyImageState } from './company-image.state';

export const COMPANY_IMAGE_MAX = 3;

const initialState: CompanyImageState = {
  selectedProductId: null,
  images: [],
  uploading: false,
  saving: false,
  error: null,
};

/** Imágenes del producto seleccionado (máximo 3). */
export const CompanyImageStore = signalStore(
  withState(initialState),
  withComputed(({ images }) => ({
    imageCount: computed(() => images().length),
    hasImages: computed(() => images().length > 0),
    canUpload: computed(() => images().length < COMPANY_IMAGE_MAX),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_IMAGE_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      return {
        selectProduct(product: CatalogProduct): void {
          patchState(store, {
            selectedProductId: product.id,
            images: product.images ?? [],
            error: null,
          });
        },

        clearProduct(): void {
          patchState(store, { selectedProductId: null, images: [], error: null });
        },

        upload: rxMethod<File>(
          pipe(
            tap(() => patchState(store, { uploading: true, error: null })),
            switchMap((file) => {
              const itemId = store.selectedProductId();
              if (!itemId) {
                patchState(store, { uploading: false, error: 'Selecciona un producto.' });
                return EMPTY;
              }
              if (store.images().length >= COMPANY_IMAGE_MAX) {
                patchState(store, {
                  uploading: false,
                  error: `Puedes subir hasta ${COMPANY_IMAGE_MAX} imágenes.`,
                });
                return EMPTY;
              }
              return repo.upload(itemId, file, store.images().length).pipe(
                tap((image) => {
                  patchState(store, {
                    images: [...store.images(), image],
                    uploading: false,
                    error: null,
                  });
                  notificationService.showSuccess('Imagen agregada.');
                }),
                catchError((error: Error) => {
                  const message = error.message || 'No se pudo subir la imagen.';
                  patchState(store, { uploading: false, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        remove: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { saving: true, error: null })),
            switchMap((imageId) => {
              const itemId = store.selectedProductId();
              if (!itemId) {
                patchState(store, { saving: false });
                return EMPTY;
              }
              return repo.remove(itemId, imageId).pipe(
                tap(() => {
                  patchState(store, {
                    images: store.images().filter((image) => image.id !== imageId),
                    saving: false,
                    error: null,
                  });
                  notificationService.showSuccess('Imagen eliminada.');
                }),
                catchError((error: Error) => {
                  const message = error.message || 'No se pudo eliminar la imagen.';
                  patchState(store, { saving: false, error: message });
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
