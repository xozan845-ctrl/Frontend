import { Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { WorkspaceNavigationStore } from '../../../workspace/public-api';
import { BrandingService } from '@core/services/branding/branding.service';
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
  private readonly vendorStore = inject(VendorStoreStore);
  private readonly branding = inject(BrandingService);
  private readonly cleanup = inject(DestroyRef).onDestroy(() => this.branding.reset());
  readonly navigation = inject(WorkspaceNavigationStore);
  readonly navGroups = this.navigation.storeGroups;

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
