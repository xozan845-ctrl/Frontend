import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthStore } from '../../../auth/public-api';
import type { Business } from '../../models/business.model';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { NavigationStore } from '@domains/navigation/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
import { WorkspaceShellComponent } from '@shared/ui/workspace-shell/workspace-shell.component';
import { resolveStorageAssetUrl, storagePublicObjectUrl } from '../../../storage/public-api';
import { COMPANY_WORKSPACE_PROVIDERS, CompanyStore } from '../../state/company/company.store';
import { BusinessContextService } from '../../services/business-context/business-context.service';

/** Shell del workspace del propietario de empresa. */
@Component({
  selector: 'app-company-shell',
  standalone: true,
  imports: [WorkspaceShellComponent],
  providers: [...COMPANY_WORKSPACE_PROVIDERS, BusinessContextService],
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
  private readonly businessContext = inject(BusinessContextService);
  private readonly cleanup = this.destroyRef.onDestroy(() => this.branding.reset());
  private readonly businesses = signal<Business[]>([]);

  /** Navegación derivada en store: sesión + permisos + manifiesto. */
  readonly navGroups = this.navigation.companyGroups;
  /** Negocios de la empresa para el selector de contexto. */
  readonly businessOptions = computed(() =>
    this.businesses().map((business) => ({ id: business.id, label: business.name })),
  );
  readonly activeBusinessId = computed(() => this.auth.user()?.negocioId ?? '');

  /** Carga los negocios y, si la sesión no trae uno, abre el predeterminado. */
  private readonly loadBusinesses = effect(() => {
    const user = this.auth.user();
    if (!user?.tenantId || this.businesses().length > 0) return;
    this.businessContext
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (businesses) => {
          this.businesses.set(businesses);
          if (!this.auth.user()?.negocioId) {
            const preferred = businesses.find((business) => business.isDefault) ?? businesses[0];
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
    const refreshToken = this.auth.refreshToken();
    if (!refreshToken) return;
    this.businessContext
      .switch(businessId, refreshToken)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.auth.setSession(response);
          if (navigate) void this.router.navigate(['/app/empresa']);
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
