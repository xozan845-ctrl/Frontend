import { Routes } from '@angular/router';
import type { Provider } from '@angular/core';
import { CLIENTS_REPOSITORY, ClientsService } from '@domains/clients/public-api';
import { CATALOG_PRODUCT_REPOSITORY, CatalogProductService } from '@domains/catalog/public-api';
import { COMPANY_PORTAL_REPOSITORY, CompanyPortalService } from '@domains/company-sales/public-api';
import { BILLING_REPOSITORY } from './repositories/billing.repository';
import { BillingService } from './services/billing/billing.service';
import { BillingStore } from './state/billing/billing.store';
import { FISCAL_CONFIG_REPOSITORY } from './repositories/fiscal-config.repository';
import { FiscalConfigService } from './services/fiscal-config/fiscal-config.service';
import { FiscalConfigStore } from './state/fiscal-config/fiscal-config.store';

const BILLING_PROVIDERS: Provider[] = [
  BillingStore,
  { provide: BILLING_REPOSITORY, useClass: BillingService },
  { provide: CLIENTS_REPOSITORY, useClass: ClientsService },
  { provide: CATALOG_PRODUCT_REPOSITORY, useClass: CatalogProductService },
  { provide: COMPANY_PORTAL_REPOSITORY, useClass: CompanyPortalService },
];

/**
 * Páginas de facturación (ADR-23). Se montan dentro del workspace de tienda
 * (`/app/tienda/facturacion`); el shell y el guard de tienda los aporta el
 * workspace padre. No tienen shell propio para evitar un sidebar anidado.
 */
export const BILLING_PAGE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'nueva' },
  {
    path: 'nueva',
    loadComponent: () => import('./pages/new-invoice/new-invoice.component'),
    providers: BILLING_PROVIDERS,
  },
  {
    path: 'facturas',
    loadComponent: () => import('./pages/invoices/invoices.component'),
    providers: BILLING_PROVIDERS,
  },
  {
    path: 'facturas/:id',
    loadComponent: () => import('./pages/invoice-detail/invoice-detail.component'),
    providers: BILLING_PROVIDERS,
  },
  {
    path: 'electronica',
    loadComponent: () => import('./pages/fiscal-config/fiscal-config.component'),
    providers: [
      FiscalConfigStore,
      { provide: FISCAL_CONFIG_REPOSITORY, useClass: FiscalConfigService },
    ],
  },
];
