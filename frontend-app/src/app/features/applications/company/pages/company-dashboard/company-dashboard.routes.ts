import type { Routes } from '@angular/router';
import { FINANCE_REPOSITORY, FinanceService } from '@domains/finance/public-api';
import { BANKS_REPOSITORY, BanksService } from '@domains/banks/public-api';
import { EXPENSES_REPOSITORY, ExpensesService } from '@domains/expenses/public-api';
import { PURCHASES_REPOSITORY, PurchasesService } from '@domains/purchases/public-api';
import { PAYABLES_REPOSITORY, PayablesService } from '@domains/payables/public-api';
import { CompanyHomeStore } from '../../state/company-home/company-home.store';
import { COMPANY_HOME_REPOSITORY } from '../../repositories/company-home.repository';
import { CompanyHomeService } from '../../services/company-home/company-home.service';

/** Ruta lazy del Inicio de empresa con su store y repositorios de solo lectura. */
export const COMPANY_DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    providers: [
      CompanyHomeStore,
      { provide: COMPANY_HOME_REPOSITORY, useClass: CompanyHomeService },
      { provide: FINANCE_REPOSITORY, useClass: FinanceService },
      { provide: BANKS_REPOSITORY, useClass: BanksService },
      { provide: EXPENSES_REPOSITORY, useClass: ExpensesService },
      { provide: PURCHASES_REPOSITORY, useClass: PurchasesService },
      { provide: PAYABLES_REPOSITORY, useClass: PayablesService },
    ],
    loadComponent: () => import('./company-dashboard.component'),
  },
];
