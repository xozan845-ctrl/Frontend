import { Routes } from '@angular/router';
import { BANKS_REPOSITORY, BanksService, BanksStore } from '../../../domains/banks/public-api';

/** Ruta lazy del módulo; el workspace padre provee `BANKS_SCOPE_CONFIG`. */
export const BANKS_ROUTES: Routes = [
  {
    path: '',
    providers: [BanksStore, { provide: BANKS_REPOSITORY, useClass: BanksService }],
    loadComponent: () => import('./pages/banks/banks.component'),
  },
];
