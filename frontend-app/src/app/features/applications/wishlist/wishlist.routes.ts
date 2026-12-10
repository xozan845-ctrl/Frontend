import { Routes } from '@angular/router';

/** Wishlist del storefront; hija de `/tienda/:storeId` (`R-AR-12`). */
export const WISHLIST_ROUTES: Routes = [
  {
    path: 'wishlist',
    loadChildren: () =>
      import('./wishlist-pages.routes').then((module) => module.WISHLIST_PAGE_ROUTES),
  },
];
