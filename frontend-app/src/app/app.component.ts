import { Component, DestroyRef, inject, signal, effect } from '@angular/core';
import { AuthStore } from './features/domains/session/public-api';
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
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthStore);
  private hadSession = false;
  private readonly sessionBoundary = effect(() => {
    const authenticated = this.auth.isAuthenticated();
    if (this.hadSession && !authenticated) void this.router.navigateByUrl('/login');
    this.hadSession = authenticated;
  });

  /** El chrome público no debe envolver los workspaces autenticados. */
  readonly isBackoffice = signal(this.isBackofficeUrl(this.router.url));

  private readonly routerEvents = this.router.events
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.isBackoffice.set(this.isBackofficeUrl(event.urlAfterRedirects));
      }
    });

  private isBackofficeUrl(url: string): boolean {
    // Los workspaces autenticados y las invitaciones públicas no llevan el
    // chrome del storefront (header, footer, carrito y soporte flotante).
    return /^\/(app|ia|i|registro\/vendedor)(\/|$|\?)/.test(url);
  }
}
