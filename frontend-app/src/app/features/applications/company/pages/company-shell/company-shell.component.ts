import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { AuthStore } from '../../../auth/public-api';
import { WorkspaceNavigationStore } from '../../../workspace/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
import { WorkspaceShellComponent } from '@shared/ui/workspace-shell/workspace-shell.component';
import { resolveStorageAssetUrl, storagePublicObjectUrl } from '../../../storage/public-api';
import { COMPANY_WORKSPACE_PROVIDERS, CompanyStore } from '../../state/company/company.store';

/** Shell del workspace del propietario de empresa. */
@Component({
  selector: 'app-company-shell',
  standalone: true,
  imports: [WorkspaceShellComponent],
  providers: COMPANY_WORKSPACE_PROVIDERS,
  templateUrl: './company-shell.component.html',
})
export default class CompanyShellComponent {
  readonly isSidebarOpen = signal(false);
  private readonly auth = inject(AuthStore);
  private readonly companyStore = inject(CompanyStore);
  private readonly branding = inject(BrandingService);
  private readonly cleanup = inject(DestroyRef).onDestroy(() => this.branding.reset());
  readonly navigation = inject(WorkspaceNavigationStore);
  readonly navGroups = this.navigation.companyGroups;

  /** Carga la empresa activa para reflejar su logo en la pestaña. */
  private readonly loadCompany = effect(() => {
    const id = this.auth.user()?.tenantId;
    if (id && this.companyStore.company()?.id !== id) {
      this.companyStore.load(id);
    }
  });

  /** La pestaña usa el logo de la empresa; si no hay, el icono por defecto. */
  private readonly syncBranding = effect(() => {
    const company = this.companyStore.company();
    const logo =
      resolveStorageAssetUrl(company?.logoUrl) ??
      (company?.logoObjectId ? storagePublicObjectUrl(company.logoObjectId) : null);
    this.branding.setLogo(logo);
  });
}
