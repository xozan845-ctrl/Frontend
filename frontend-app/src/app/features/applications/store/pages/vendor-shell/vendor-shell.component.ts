import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { AuthStore } from '../../../auth/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { WorkspaceNavigationStore } from '@domains/workspace-navigation/public-api';
import { WorkspaceShellComponent } from '@shared/ui/workspace-shell/workspace-shell.component';
import { resolveStorageAssetUrl, storagePublicObjectUrl } from '../../../storage/public-api';
import { VendorStoreStore } from '../../state/vendor-store/vendor-store.store';

/**
 * Shell del panel del vendedor (ADR-20): mantiene el estado del drawer móvil,
 * branding de la tienda y la navegación filtrada por permisos. La estructura
 * visual vive en `WorkspaceShellComponent`, compartida con el resto de workspaces.
 */
@Component({
  selector: 'app-vendor-shell',
  standalone: true,
  imports: [WorkspaceShellComponent],
  templateUrl: './vendor-shell.component.html',
})
export default class VendorShellComponent {
  readonly isSidebarOpen = signal(false);
  private readonly auth = inject(AuthStore);
  private readonly capabilities = inject(CapabilitiesStore);
  private readonly navigation = inject(WorkspaceNavigationStore);
  private readonly vendorStore = inject(VendorStoreStore);
  private readonly branding = inject(BrandingService);
  private readonly cleanup = inject(DestroyRef).onDestroy(() => this.branding.reset());

  readonly navGroups = this.navigation.storeGroups;

  private readonly loadCapabilities = effect(() => {
    const user = this.auth.user();
    if (!user?.tenantId) {
      if (this.capabilities.manifest()) this.capabilities.reset();
      return;
    }
    void this.capabilities.ensureLoaded(user);
  });

  /** Carga la tienda del vendedor para reflejar su logo en la pestaña. */
  private readonly loadStore = this.vendorStore.load();

  /** La pestaña usa el logo de la tienda; si no hay, el icono por defecto. */
  private readonly syncBranding = effect(() => {
    const store = this.vendorStore.store();
    const logo =
      resolveStorageAssetUrl(store?.logoUrl) ??
      resolveStorageAssetUrl(store?.companyLogoUrl) ??
      (store?.logoObjectId ? storagePublicObjectUrl(store.logoObjectId) : null);
    this.branding.setLogo(logo);
  });
}
