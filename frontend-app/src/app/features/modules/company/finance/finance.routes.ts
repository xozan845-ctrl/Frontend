import { Route, Routes } from '@angular/router';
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
import { COMPANY_BANKS_SCOPE_CONFIG } from '../../../applications/company/constants/company-banks.config';
import { BANKS_SCOPE_CONFIG } from '@shared/banks/constants/banks-config.tokens';
import { BANKS_REPOSITORY, BanksService, BanksStore } from '../../../domains/banks/public-api';
import { FinanceStore, type FinanceTab } from '../../../domains/finance/public-api';
import { CLIENTS_REPOSITORY, ClientsService } from '../../../domains/clients/public-api';
import { FINANCE_REPOSITORY, FinanceService } from '../../../domains/finance/public-api';

/**
 * La caja consume las ventas cobradas para construir el libro de movimientos.
 * Por eso la ruta provee el mismo store de ventas que `/app/empresa/ventas`, además
 * de `BanksStore` para la sección de bancos y transferencias.
 */
function financeRoute(tab: FinanceTab): Route {
  return {
    path: '',
    providers: [
      FinanceStore,
      BanksStore,
      CompanySalesStore,
      { provide: FINANCE_REPOSITORY, useClass: FinanceService },
      { provide: BANKS_SCOPE_CONFIG, useValue: COMPANY_BANKS_SCOPE_CONFIG },
      { provide: BANKS_REPOSITORY, useClass: BanksService },
      { provide: COMPANY_PORTAL_REPOSITORY, useClass: CompanyPortalService },
      {
        provide: COMPANY_ORDERS_SOURCE,
        useFactory: (repository: CompanyPortalRepository) => createCompanyOrdersSource(repository),
        deps: [COMPANY_PORTAL_REPOSITORY],
      },
      { provide: CATALOG_PRODUCT_REPOSITORY, useClass: CatalogProductService },
      { provide: CLIENTS_REPOSITORY, useClass: ClientsService },
    ],
    data: { tab },
    loadComponent: () => import('./pages/finance/finance.component'),
  };
}

/** Ruta de Caja del workspace de empresa. */
export const CASH_ROUTES: Routes = [financeRoute('cash')];
