import { Routes } from '@angular/router';
import { moduleGuard } from '../../../auth/public-api';
import { COMPANY_INVITATION_REPOSITORY } from '../../repositories/company-invitation.repository';
import { COMPANY_PORTAL_REPOSITORY } from '@domains/company-sales/public-api';
import { CompanyPortalService } from '@domains/company-sales/public-api';
import { CompanyInvitationService } from '../../services/company-invitation/company-invitation.service';
import { CompanyInvitationsStore } from '../../state/company-invitations/company-invitations.store';
import { CompanyPortalStore } from '@domains/company-sales/public-api';
import { SellerAvatarStore } from '../../state/seller-avatar/seller-avatar.store';
import { STORAGE_REPOSITORY, StorageService } from '../../../storage/public-api';
import { CompanyPersonalService } from '../../services/company-personal/company-personal.service';
import { CompanyPersonalStore } from '../../state/company-personal/company-personal.store';

/**
 * Ruta lazy de Personal. Incluye los providers del flujo legacy de
 * participación para la pestaña embebida (`R-LZ-1`).
 */
export const COMPANY_PERSONAL_ROUTES: Routes = [
  {
    path: '',
    canActivate: [moduleGuard('company.personal')],
    providers: [
      CompanyPersonalStore,
      CompanyPersonalService,
      CompanyInvitationsStore,
      { provide: COMPANY_INVITATION_REPOSITORY, useClass: CompanyInvitationService },
      CompanyPortalStore,
      { provide: COMPANY_PORTAL_REPOSITORY, useClass: CompanyPortalService },
      SellerAvatarStore,
      { provide: STORAGE_REPOSITORY, useClass: StorageService },
    ],
    loadComponent: () => import('./company-personal.component'),
  },
];
