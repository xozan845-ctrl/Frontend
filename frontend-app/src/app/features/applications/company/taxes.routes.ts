import { Routes } from '@angular/router';
import { TaxStore } from './state/company-tax/company-tax.store';
import { TAX_REPOSITORY } from './repositories/company-tax.repository';
import { TaxService } from './services/company-tax/company-tax.service';

/** Rutas lazy de impuestos de empresa. */
export const TAXES_ROUTES: Routes = [
  {
    path: '',
    providers: [TaxStore, { provide: TAX_REPOSITORY, useClass: TaxService }],
    loadComponent: () => import('./pages/company-taxes/company-taxes.component'),
  },
];
