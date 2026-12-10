import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import type { CreateReviewInput, Review } from '../../models/review.model';
import { REVIEW_REPOSITORY } from '../../repositories/review.repository';
import type { ReviewsState } from './reviews.state';

const initialState: ReviewsState = {
  byProduct: {},
  summaries: {},
  loading: false,
};

/** Reseñas del storefront; los datos viven en Core Engine (`R-AR-23`). */
export const ReviewsStore = signalStore(
  withState(initialState),
  withMethods(
    (
      store,
      repo = inject(REVIEW_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      getReviewsByProductId(productId: string | number): Review[] {
        return store.byProduct()[String(productId)] ?? [];
      },

      getAverageRating(productId: string | number): number {
        return store.summaries()[String(productId)]?.average ?? 0;
      },

      getReviewCount(productId: string | number): number {
        return store.summaries()[String(productId)]?.count ?? 0;
      },

      /** Carga las reseñas públicas de un producto. */
      async load(productId: string | number): Promise<void> {
        const key = String(productId);
        patchState(store, { loading: true });
        try {
          const page = await firstValueFrom(repo.listPublic(key, 1, 20));
          patchState(store, {
            byProduct: { ...store.byProduct(), [key]: page.items },
            summaries: {
              ...store.summaries(),
              [key]: { average: page.average, count: page.total },
            },
            loading: false,
          });
        } catch {
          patchState(store, {
            byProduct: { ...store.byProduct(), [key]: [] },
            loading: false,
          });
        }
      },

      /** Publica una reseña del comprador y actualiza el caché local. */
      async addReview(input: CreateReviewInput): Promise<boolean> {
        try {
          const review = await firstValueFrom(repo.create(input));
          const key = String(review.productId);
          const reviews = [review, ...(store.byProduct()[key] ?? [])];
          const average =
            Math.round(
              (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length) * 10,
            ) / 10;
          patchState(store, {
            byProduct: { ...store.byProduct(), [key]: reviews },
            summaries: {
              ...store.summaries(),
              [key]: { average, count: reviews.length },
            },
          });
          notificationService.showSuccess('Reseña publicada.');
          return true;
        } catch (error) {
          const message = (error as Error)?.message || 'No se pudo publicar.';
          notificationService.showError(message);
          return false;
        }
      },
    }),
  ),
);
