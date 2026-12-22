import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Header } from './layout/header/header.component';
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
  readonly showFooter = signal(true);
  readonly showPrismaHeader = signal(false);

  private readonly init = this.syncChrome(this.router.url);

  private readonly routerEvents = this.router.events
    .pipe(takeUntilDestroyed(inject(DestroyRef)))
    .subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.syncChrome(event.urlAfterRedirects);
      }
    });

  /**
   * Backoffice e invitaciones ocultan todo el chrome; acceso y alta de empresa
   * usan una cabecera compacta y ocultan el footer. Los segmentos del outlet principal ignoran
   * parámetros de matriz, query parameters y fragmentos (`Router.parseUrl`).
   */
  private syncChrome(url: string): void {
    const path =
      this.router
        .parseUrl(url)
        .root.children['primary']?.segments.map((segment) => segment.path)
        .join('/') ?? '';
    const match =
      /^(app|ia|i|incorporacion|registro\/vendedor)(?:\/|$)|^(crear-empresa|login|register)$/.exec(
        path,
      );
    this.isBackoffice.set(!!match?.[1]);
    this.showFooter.set(!match);
    this.showPrismaHeader.set(!!match && !match[1]);
  }
}
