import { Routes } from '@angular/router';
import { COMPANY_PORTAL_REPOSITORY } from '@domains/company-sales/public-api';
import { CompanyPortalService } from '@domains/company-sales/public-api';
import { CompanyPersonalService } from './services/company-personal/company-personal.service';
import { StoreInvitationStore } from './state/store-invitation/store-invitation.store';

/** Ruta pública del enlace para crear tienda (`/crear-tienda/:token`). */
export const STORE_INVITATION_ROUTES: Routes = [
  {
    path: '',
    providers: [
      CompanyPersonalService,
      StoreInvitationStore,
      { provide: COMPANY_PORTAL_REPOSITORY, useClass: CompanyPortalService },
    ],
    loadComponent: () => import('./pages/store-invitation/store-invitation.component'),
  },
];
