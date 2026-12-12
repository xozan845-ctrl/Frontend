import { Routes } from '@angular/router';
import { REVIEW_REPOSITORY, ReviewsService, ReviewsStore } from '@domains/storefront/public-api';

/** Home del storefront; se monta como hijo de `/tienda/:storeId` (`R-AR-12`). */
export const HOME_ROUTES: Routes = [
  {
    path: '',
    providers: [ReviewsStore, { provide: REVIEW_REPOSITORY, useClass: ReviewsService }],
    loadComponent: () => import('./pages/home/home.component'),
  },
];

/** Entrada raíz de la plataforma multi-tienda (sin tienda en la URL). */
export const ROOT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/root-redirect/root-redirect.component'),
  },
];
