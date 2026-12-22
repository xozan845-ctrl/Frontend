import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { ProductStore } from '../../features/applications/shop/public-api';
import { NotificationService } from '../../core/services/notification/notification.service';
import { StoreConfigService } from '../../core/services/store-config/store-config.service';

@Component({
  selector: 'app-footer',
  imports: [RouterLink],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css',
})
export class Footer {
  private readonly notificationService = inject(NotificationService);
  private readonly storeConfig = inject(StoreConfigService);
  private readonly productStore = inject(ProductStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private readonly currentPath = signal(this.readPath(this.router.url));
  private readonly navigation = this.router.events
    .pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe((event) => this.currentPath.set(this.readPath(event.urlAfterRedirects)));

  readonly isStorefront = computed(() => /^tienda(?:\/|$)/.test(this.currentPath()));
  /** Tienda activa (de la URL) para enlaces store-scoped. */
  readonly storeId = computed(() =>
    this.isStorefront() ? (this.productStore.storeId() ?? '') : '',
  );
  readonly store = this.productStore.store;
  readonly homeLink = computed(() =>
    this.isStorefront() && this.storeId() ? ['/tienda', this.storeId()] : ['/'],
  );
  readonly shopLink = computed(() =>
    this.isStorefront() && this.storeId() ? ['/tienda', this.storeId(), 'shop'] : ['/'],
  );
  readonly wishlistLink = computed(() =>
    this.isStorefront() && this.storeId() ? ['/tienda', this.storeId(), 'wishlist'] : ['/'],
  );
  readonly brandName = computed(() =>
    this.isStorefront() ? this.store()?.name || this.companyInfo.name : this.companyInfo.name,
  );
  readonly brandDescription = computed(() =>
    this.isStorefront()
      ? this.store()?.about?.trim() || this.store()?.description || ''
      : 'Hardware de alto rendimiento. Selección editorial de tecnología sin concesiones para profesionales exigentes.',
  );
  readonly socialLinks = computed(() =>
    this.isStorefront() ? this.productStore.socialLinks() : [],
  );
  readonly policies = computed(() => {
    if (!this.isStorefront()) return [];
    const current = this.store()?.policies;
    if (!current) return [];
    return [
      { key: 'envio', label: 'Envíos', text: current.envio.trim() },
      { key: 'devolucion', label: 'Devoluciones', text: current.devolucion.trim() },
      { key: 'privacidad', label: 'Privacidad', text: current.privacidad.trim() },
    ].filter((policy) => policy.text);
  });

  get companyInfo() {
    return this.storeConfig.companyInfo();
  }
  readonly currentYear = new Date().getFullYear();

  /** R-SE-9: sin handlers inline (la CSP bloquea `onclick`). */
  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onNewsletterSubmit(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    this.notificationService.showSuccess('¡Gracias por suscribirte a nuestra newsletter!');
    form.reset();
  }

  private readPath(url: string): string {
    return (
      this.router
        .parseUrl(url)
        .root.children['primary']?.segments.map((segment) => segment.path)
        .join('/') ?? ''
    );
  }
}
