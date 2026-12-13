import { Routes } from '@angular/router';
import { moduleGuard } from '../../../auth/public-api';
import { CompanyBusinessesService } from '../../services/company-businesses/company-businesses.service';
import { CompanyBusinessesStore } from '../../state/company-businesses/company-businesses.store';

/**
 * Ruta lazy de administración de negocios. El store y el servicio se proveen
 * aquí para que el catálogo vertical/pack y las mutaciones no entren en el
 * bundle inicial (`R-LZ-1`, `R-PF-1`).
 */
export const COMPANY_BUSINESSES_ROUTES: Routes = [
  {
    path: '',
    canActivate: [moduleGuard('company.businesses')],
    providers: [CompanyBusinessesStore, CompanyBusinessesService],
    loadComponent: () => import('./company-businesses.component'),
  },
];
