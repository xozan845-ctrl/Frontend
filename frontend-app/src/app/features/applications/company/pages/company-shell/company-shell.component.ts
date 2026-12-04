import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { AuthStore } from '../../../auth/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { WorkspaceNavigationStore } from '@domains/workspace-navigation/public-api';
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
  private readonly capabilities = inject(CapabilitiesStore);
  private readonly navigation = inject(WorkspaceNavigationStore);
  private readonly companyStore = inject(CompanyStore);
  private readonly branding = inject(BrandingService);
  private readonly cleanup = inject(DestroyRef).onDestroy(() => this.branding.reset());

  /** Navegación derivada en store: sesión + permisos + manifiesto. */
  readonly navGroups = this.navigation.companyGroups;

  /** Carga el manifiesto del tenant/negocio activo al entrar al workspace. */
  private readonly loadCapabilities = effect(() => {
    const user = this.auth.user();
    if (!user?.tenantId) {
      if (this.capabilities.manifest()) this.capabilities.reset();
      return;
    }
    void this.capabilities.ensureLoaded(user);
  });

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
