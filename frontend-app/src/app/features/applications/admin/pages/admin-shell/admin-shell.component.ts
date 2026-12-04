import { Component, inject, signal } from '@angular/core';
import { NavigationStore } from '@domains/navigation/public-api';
import { WorkspaceShellComponent } from '@shared/ui/workspace-shell/workspace-shell.component';

/** Shell del workspace de plataforma (admin/super_admin). */
@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [WorkspaceShellComponent],
  templateUrl: './admin-shell.component.html',
})
export default class AdminShellComponent {
  readonly isSidebarOpen = signal(false);
  private readonly navigation = inject(NavigationStore);

  readonly navGroups = this.navigation.platformGroups;
}
