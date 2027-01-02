import {
  Component,
  ElementRef,
  HostListener,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';
import type { CapabilityModuleGroup } from '../../../core/workspace/models/capability-module.model';
import { HideOnScrollDirective } from '../../directives/hide-on-scroll.directive';
import { WorkspaceSidebarComponent } from '../workspace-sidebar/workspace-sidebar.component';

/**
 * Chrome compartido de los workspaces (`R-AR-16`).
 *
 * Es presentacional: recibe la navegación ya filtrada por contexto/permisos y
 * el estado del drawer. El shell de cada feature conserva su branding, stores y
 * reglas de negocio; así company/store/admin/logistics comparten la misma
 * estructura visual sin acoplarse entre features.
 */
@Component({
  selector: 'app-workspace-shell',
  standalone: true,
  imports: [RouterOutlet, WorkspaceSidebarComponent, HideOnScrollDirective],
  templateUrl: './workspace-shell.component.html',
})
export class WorkspaceShellComponent {
  readonly groups = input.required<readonly CapabilityModuleGroup[]>();
  readonly sidebarLabel = input.required<string>();
  readonly eyebrow = input('');
  readonly title = input('');
  readonly wide = input(false);
  readonly labelTopPadding = input(false);
  readonly contextLabel = input('');
  readonly sidebarId = input('workspace-sidebar');
  readonly toggleTestId = input('workspace-sidebar-toggle');
  readonly open = input(false);

  readonly openChange = output<boolean>();
  readonly itemSelected = output<void>();

  private readonly mobileBar = viewChild<ElementRef<HTMLElement>>('mobileBar');
  /** Altura real de la barra sticky (< lg); 0 en escritorio o si no existe. */
  readonly stickyHeaderHeight = signal('0px');

  private readonly measureMobileBar = effect((onCleanup) => {
    const bar = this.mobileBar()?.nativeElement;
    if (!bar || typeof window === 'undefined') return;
    const update = (): void => {
      const height = Math.max(0, Math.round(bar.getBoundingClientRect().height));
      this.stickyHeaderHeight.set(`${height}px`);
    };
    update();
    window.addEventListener('resize', update, { passive: true });
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => update());
    observer?.observe(bar);
    onCleanup(() => {
      window.removeEventListener('resize', update);
      observer?.disconnect();
    });
  });

  @HostListener('document:keydown.escape')
  closeSidebar(): void {
    this.openChange.emit(false);
  }

  onItemSelected(): void {
    this.itemSelected.emit();
    this.openChange.emit(false);
  }
}
