import { Routes } from '@angular/router';
import { moduleGuard } from '../../../auth/public-api';
import { COMPANY_PORTAL_REPOSITORY } from '@domains/company-sales/public-api';
import { CompanyPortalService } from '@domains/company-sales/public-api';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import { CompanyPersonalStore } from '../../state/company-personal/company-personal.store';

/**
 * Ruta lazy de Personal. El flujo legacy de participación de vendedores fue
 * retirado del backend y de la UI; la pestaña Participación solo conserva un
 * aviso que lleva a Invitaciones. El portal de tiendas sigue siendo necesario
 * para asignar una tienda al invitar personal.
 */
export const COMPANY_PERSONAL_ROUTES: Routes = [
  {
    path: '',
    canActivate: [moduleGuard('company.personal')],
    providers: [
      CompanyPersonalStore,
      CompanyPersonalService,
      CompanyPortalStore,
      { provide: COMPANY_PORTAL_REPOSITORY, useClass: CompanyPortalService },
    ],
    loadComponent: () => import('./company-personal.component'),
  },
];
