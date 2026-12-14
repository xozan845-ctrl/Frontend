import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthStore } from '../../../auth/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { NavigationStore } from '@domains/navigation/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
import { WorkspaceShellComponent } from '@shared/ui/workspace-shell/workspace-shell.component';
import { resolveStorageAssetUrl, storagePublicObjectUrl } from '../../../storage/public-api';
import { COMPANY_WORKSPACE_PROVIDERS, CompanyStore } from '../../state/company/company.store';
import { BusinessContextStore } from '../../state/business-context/business-context.store';

/** Shell del workspace de empresa (propietario o personal delegado). */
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
  private readonly navigation = inject(NavigationStore);
  private readonly companyStore = inject(CompanyStore);
  private readonly branding = inject(BrandingService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly businessContext = inject(BusinessContextStore);
  private readonly cleanup = this.destroyRef.onDestroy(() => {
    this.branding.reset();
    this.businessContext.reset();
  });

  /** Navegación derivada en store: sesión + permisos + manifiesto. */
  readonly navGroups = this.navigation.companyGroups;
  /** Negocios de la empresa para el selector de contexto. */
  readonly businessOptions = this.businessContext.options;
  readonly activeBusinessId = this.businessContext.activeBusinessId;

  readonly isOwner = computed(() => this.auth.isCompanyOwner());
  readonly companyName = computed(() => this.companyStore.company()?.name?.trim() || '');
  readonly workspaceTitle = computed(() =>
    this.isOwner() ? this.companyName() || 'Workspace empresarial' : 'Workspace del negocio',
  );
  readonly workspaceEyebrow = computed(() => (this.isOwner() ? 'Empresa' : 'Negocio'));
  readonly workspaceContext = computed(() =>
    this.isOwner()
      ? this.companyName() || 'Empresa'
      : this.businessContext.activeBusinessName() || 'Negocio',
  );
  readonly workspaceSidebarLabel = computed(() =>
    this.isOwner() ? 'Navegación de la empresa' : 'Navegación del negocio',
  );

  /** Carga los negocios y, si la sesión no trae uno, abre el predeterminado. */
  private readonly loadBusinesses = effect(() => {
    const user = this.auth.user();
    if (!user?.tenantId || this.businessContext.businesses().length > 0) return;
    this.businessContext
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          if (!this.auth.user()?.negocioId) {
            const preferred = this.businessContext.defaultBusiness();
            if (preferred) this.changeBusiness(preferred.id, false);
          }
        },
      });
  });

  onBusinessChange(businessId: string): void {
    this.changeBusiness(businessId, true);
  }

  onBusinessSelected(event: Event): void {
    const businessId = (event.target as HTMLSelectElement | null)?.value ?? '';
    if (businessId) this.onBusinessChange(businessId);
  }

  private changeBusiness(businessId: string, navigate: boolean): void {
    this.businessContext
      .switchBusiness(businessId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (switched) => {
          if (switched && navigate) void this.router.navigate(['/app/empresa']);
        },
      });
  }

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
