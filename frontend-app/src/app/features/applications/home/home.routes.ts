import { Routes } from '@angular/router';
import { appEntryGuard } from '../auth/public-api';

/** Home del storefront; se monta como hijo de `/tienda/:storeId` (`R-AR-12`). */
export const HOME_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'shop',
  },
];

/** Entrada autenticada de la aplicación; marketing vive en su sitio separado. */
export const ROOT_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [appEntryGuard],
    loadComponent: () => import('./pages/store-entry/store-entry.component'),
  },
];
