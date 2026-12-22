import { Routes } from '@angular/router';
import type { Provider } from '@angular/core';
import { REVIEW_REPOSITORY, ReviewsService, ReviewsStore } from '@domains/storefront/public-api';
import { HOME_ROUTES } from '../home/home.routes';
import { CART_ROUTES } from '../cart/cart.routes';
import { WISHLIST_ROUTES } from '../wishlist/wishlist.routes';
import { storefrontResolver } from './resolvers/storefront/storefront.resolver';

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

/** Rutas completas del storefront bajo `/tienda/:storeId` (shell lazy). */
export const STOREFRONT_ROUTES: Routes = [
  {
    path: 'tienda/:storeId',
    resolve: { storefront: storefrontResolver },
    loadComponent: () => import('./pages/storefront-shell/storefront-shell.component'),
    children: [...HOME_ROUTES, ...SHOP_ROUTES, ...CART_ROUTES, ...WISHLIST_ROUTES],
  },
];
