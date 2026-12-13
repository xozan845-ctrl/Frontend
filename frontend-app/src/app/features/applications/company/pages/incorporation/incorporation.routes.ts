import { Routes } from '@angular/router';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import { IncorporationStore } from '../../state/incorporation/incorporation.store';

/**
 * Ruta pública de incorporación (`/incorporacion/:token`). El backend valida el
 * token y crea la cuenta; no exige sesión previa (R-SE-6).
 */
export const INCORPORATION_ROUTES: Routes = [
  {
    path: '',
    providers: [CompanyPersonalService, IncorporationStore],
    loadComponent: () => import('./incorporation.component'),
  },
];
