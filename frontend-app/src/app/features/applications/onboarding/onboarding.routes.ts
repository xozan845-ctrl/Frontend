import { Routes } from '@angular/router';
import { StoreWizardStore } from './state/store-wizard/store-wizard.store';
import { STORE_REPOSITORY } from './repositories/store.repository';
import { CATALOG_REPOSITORY } from './repositories/catalog.repository';
import { StoreService } from './services/store/store.service';
import { CatalogService } from './services/catalog/catalog.service';
import {
  CATALOG_PRODUCT_REPOSITORY,
  CatalogProductService,
} from '../../domains/catalog/public-api';
import {
  businessContextGuard,
  companyOwnerRedirectGuard,
  workspaceGuard,
} from '../auth/public-api';

/**
 * Empresa, negocio adicional y tienda tienen altas distintas (`R-AR-12`).
 * `/crear-tienda` requiere sesión y contexto de negocio autorizado.
 *
 * La infraestructura de `stores` (puertos, servicios y `StoreWizardStore`) se
 * provee aquí, en la ruta cargada con `loadChildren`, para que no forme parte
 * del bundle inicial (`R-LZ-1`, `R-PF-1`). `StoreWizardStore` se provee para que
 * cada visita empiece limpia.
 */
export const ONBOARDING_ROUTES: Routes = [
  {
    path: 'crear-empresa',
    data: { mode: 'company' },
    canActivate: [companyOwnerRedirectGuard],
    loadComponent: () => import('./pages/create-business/create-business.component'),
  },
  {
    path: 'app/empresa/negocios',
    canActivate: [workspaceGuard],
    data: { mode: 'business', workspace: 'company' },
    loadComponent: () => import('./pages/create-business/create-business.component'),
  },
  {
    path: 'crear-tienda',
    canActivate: [businessContextGuard],
    loadComponent: () => import('./pages/create-store/create-store.component'),
    providers: [
      StoreWizardStore,
      { provide: STORE_REPOSITORY, useClass: StoreService },
      { provide: CATALOG_REPOSITORY, useClass: CatalogService },
      { provide: CATALOG_PRODUCT_REPOSITORY, useClass: CatalogProductService },
    ],
  },
];
