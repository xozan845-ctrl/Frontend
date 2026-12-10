import type { Routes } from '@angular/router';
import { REVIEW_REPOSITORY, ReviewsService, ReviewsStore } from '@domains/storefront/public-api';
import { WishlistPageStore } from './state/wishlist-page/wishlist-page.store';

/** Wishlist con su store de reseñas y su VM lazy. */
export const WISHLIST_PAGE_ROUTES: Routes = [
  {
    path: '',
    providers: [
      ReviewsStore,
      WishlistPageStore,
      { provide: REVIEW_REPOSITORY, useClass: ReviewsService },
    ],
    loadComponent: () => import('./pages/wishlist/wishlist.component'),
  },
];
