import { computed, inject } from '@angular/core';
import { signalStore, withComputed } from '@ngrx/signals';
import { ReviewsStore, WishlistStore } from '@domains/storefront/public-api';

/** Vista de la lista de deseos con la calificación de cada producto. */
export const WishlistPageStore = signalStore(
  withComputed(() => {
    const wishlist = inject(WishlistStore);
    const reviews = inject(ReviewsStore);

    return {
      wishlistVms: computed(() =>
        wishlist.items().map((product) => ({
          product,
          avgRating: reviews.getAverageRating(product.itemId ?? product.id),
          reviewCount: reviews.getReviewsByProductId(product.itemId ?? product.id).length,
        })),
      ),
    };
  }),
);
