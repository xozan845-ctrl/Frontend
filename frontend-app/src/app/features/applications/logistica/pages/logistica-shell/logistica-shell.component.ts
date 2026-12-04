import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthStore } from '../../../auth/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { WorkspaceNavigationStore } from '@domains/workspace-navigation/public-api';
import { WorkspaceShellComponent } from '@shared/ui/workspace-shell/workspace-shell.component';

/**
 * Shell del módulo de logística (ADR-25). Comparte el chrome con el resto de
 * workspaces y resuelve la navegación del registro según el contexto de la URL
 * (`/app/logistica`, `/app/empresa/logistica` o `/app/tienda/logistica`).
 */
@Component({
  selector: 'app-logistica-shell',
  standalone: true,
  imports: [WorkspaceShellComponent],
  templateUrl: './logistica-shell.component.html',
})
export default class LogisticaShellComponent {
  private readonly router = inject(Router);
  private readonly authStore = inject(AuthStore);
  private readonly capabilities = inject(CapabilitiesStore);
  private readonly navigation = inject(WorkspaceNavigationStore);
  readonly isSidebarOpen = signal(false);

  private readonly loadCapabilities = effect(() => {
    const user = this.authStore.user();
    if (!user?.tenantId) {
      if (this.capabilities.manifest()) this.capabilities.reset();
      return;
    }
    void this.capabilities.ensureLoaded(user);
  });
  readonly basePath = computed(() => {
    const url = this.router.url;
    if (url.startsWith('/app/empresa/logistica')) return '/app/empresa/logistica';
    if (url.startsWith('/app/tienda/logistica')) return '/app/tienda/logistica';
    if (url.startsWith('/app/logistica')) return '/app/logistica';
    return '/app/logistica';
  });
  readonly contextLabel = computed(() => {
    if (this.basePath() === '/app/empresa/logistica') return 'Logística · Empresa';
    if (this.basePath() === '/app/tienda/logistica') return 'Logística · Tienda';
    if (this.authStore.user()?.logisticsCompanyId) return 'Empresa logística';
    return 'Logística';
  });

  readonly navGroups = this.navigation.logisticsGroups;

  private readonly syncBasePath = effect(() =>
    this.navigation.setLogisticsBasePath(this.basePath()),
  );
}
