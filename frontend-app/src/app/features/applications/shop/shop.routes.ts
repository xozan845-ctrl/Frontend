import { Routes } from '@angular/router';
import type { Provider } from '@angular/core';
import { REVIEW_REPOSITORY, ReviewsService, ReviewsStore } from '@domains/storefront/public-api';

const REVIEW_PROVIDERS: Provider[] = [
  ReviewsStore,
  { provide: REVIEW_REPOSITORY, useClass: ReviewsService },
];

/**
 * Rutas del storefront de productos, hijas de `/tienda/:storeId` (`R-AR-12`).
 * El catálogo y las ofertas son públicos (`GET /tiendas/:id`), así que no
 * exigen sesión; solo el checkout (crear orden) la requiere.
 */
export const SHOP_ROUTES: Routes = [
  {
    path: 'shop',
    providers: REVIEW_PROVIDERS,
    loadComponent: () => import('./pages/product-list/product-list.component'),
  },
  {
    path: 'producto/:id',
    providers: REVIEW_PROVIDERS,
    loadComponent: () => import('./pages/product-detail/product-detail.component'),
  },
];
