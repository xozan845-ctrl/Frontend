import { Routes } from '@angular/router';
import { CompanyAccountingStore } from '../../state/company-accounting/company-accounting.store';
import { COMPANY_ACCOUNTING_REPOSITORY } from '../../repositories/company-accounting.repository';
import { CompanyAccountingService } from '../../services/company-accounting/company-accounting.service';

/** Rutas lazy de contabilidad y proyecciones de empresa. */
export const COMPANY_ACCOUNTING_ROUTES: Routes = [
  {
    path: '',
    providers: [
      CompanyAccountingStore,
      { provide: COMPANY_ACCOUNTING_REPOSITORY, useClass: CompanyAccountingService },
    ],
    loadComponent: () => import('./company-accounting.component'),
  },
];
