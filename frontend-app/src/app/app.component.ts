import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Header } from './layout/header/header.component';
import { HideOnScrollDirective } from './shared/directives/hide-on-scroll.directive';
import { Footer } from './layout/footer/footer.component';
import { CartDrawerComponent } from './features/applications/cart/pages/cart-drawer/cart-drawer.component';
import { ToastComponent } from './shared/ui/notification/toast.component';
import { PwaNoticeComponent } from './shared/ui/pwa-notice/pwa-notice.component';
import { FloatingSupportComponent } from './shared/ui/floating-support/floating-support.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    Header,
    HideOnScrollDirective,
    Footer,
    CartDrawerComponent,
    ToastComponent,
    PwaNoticeComponent,
    FloatingSupportComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class App {
  private readonly router = inject(Router);

  readonly isBackoffice = signal(false);
  readonly isStorefront = signal(false);
  readonly showHeaderAndFooter = signal(false);

  // Antes de la primera navegación, router.url aún puede ser la raíz provisional.
  private readonly init = this.router.navigated && this.syncChrome(this.router.url);

  private readonly routerEvents = this.router.events
    .pipe(takeUntilDestroyed(inject(DestroyRef)))
    .subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.syncChrome(event.urlAfterRedirects);
      }
    });

  /**
   * Las páginas de acceso y alta conservan el soporte flotante.
   * El outlet principal excluye parámetros de matriz, consulta y fragmentos.
   */
  private syncChrome(url: string): void {
    const path =
      this.router
        .parseUrl(url)
        .root.children['primary']?.segments.map((segment) => segment.path)
        .join('/') ?? '';
    const match =
      /^(app|ia|incorporacion|crear-tienda)(?:\/|$)|^(crear-empresa|login|register)$/.exec(path);
    this.isBackoffice.set(!!match?.[1]);
    this.isStorefront.set(/^tienda(?:\/|$)/.test(path));
    this.showHeaderAndFooter.set(!match);
  }
}
