import { Routes } from '@angular/router';
import {
  EXPENSES_REPOSITORY,
  ExpensesService,
  ExpensesStore,
} from '../../../domains/expenses/public-api';

/** Ruta lazy del módulo de gastos; el dominio es compartido por empresa. */
export const EXPENSES_ROUTES: Routes = [
  {
    path: '',
    providers: [ExpensesStore, { provide: EXPENSES_REPOSITORY, useClass: ExpensesService }],
    loadComponent: () => import('./pages/expenses/expenses.component'),
  },
];
