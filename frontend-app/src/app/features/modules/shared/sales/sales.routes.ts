import { Routes } from '@angular/router';
import {
  CATALOG_PRODUCT_REPOSITORY,
  CatalogProductService,
} from '../../../domains/catalog/public-api';
import {
  COMPANY_ORDERS_SOURCE,
  COMPANY_PORTAL_REPOSITORY,
  CompanyPortalService,
  CompanySalesStore,
  createCompanyOrdersSource,
  type CompanyPortalRepository,
} from '../../../domains/company-sales/public-api';
import {
  COMPANY_SERVICE_REPOSITORY,
  CompanyServiceApiService,
  CompanyServicesStore,
} from '../../../domains/company-catalog/public-api';
import { CLIENTS_REPOSITORY, ClientsService } from '../../../domains/clients/public-api';

/**
 * Rutas del módulo compartido de Ventas. La composición vive aquí; el dominio,
 * el store y los adaptadores siguen en `features/applications/company` y se consumen por su
 * API pública (ADR-63).
 */
export const SALES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/company-sales/company-sales.component'),
    providers: [
      CompanySalesStore,
      CompanyServicesStore,
      { provide: COMPANY_PORTAL_REPOSITORY, useClass: CompanyPortalService },
      {
        provide: COMPANY_ORDERS_SOURCE,
        useFactory: (repository: CompanyPortalRepository) => createCompanyOrdersSource(repository),
        deps: [COMPANY_PORTAL_REPOSITORY],
      },
      { provide: CATALOG_PRODUCT_REPOSITORY, useClass: CatalogProductService },
      { provide: COMPANY_SERVICE_REPOSITORY, useClass: CompanyServiceApiService },
      { provide: CLIENTS_REPOSITORY, useClass: ClientsService },
    ],
  },
];
