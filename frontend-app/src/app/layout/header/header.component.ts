import { Component, DestroyRef, ElementRef, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs/operators';
import { CommonModule, DOCUMENT } from '@angular/common';
import { AuthStore, isCompanyOwnerRole } from '../../features/domains/session/public-api';
import { CartStore, CartUiStore } from '../../features/applications/cart/public-api';
import { ProductStore } from '../../features/applications/shop/public-api';
import { WishlistStore } from '../../features/applications/wishlist/public-api';
import { StoreConfigService } from '../../core/services/store-config/store-config.service';
import { SearchAutocompleteComponent } from '../../features/applications/shop/public-ui';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, CommonModule, SearchAutocompleteComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  host: {
    '(window:scroll)': 'scroll()',
    '(document:keydown.escape)': 'onEscape()',
    '[class.header-hidden]': 'isScrolled()',
    '[attr.inert]': "isScrolled() ? '' : null",
  },
})
export class Header {
  readonly authStore = inject(AuthStore);
  readonly cartStore = inject(CartStore);
  readonly cartUiStore = inject(CartUiStore);
  readonly wishlistStore = inject(WishlistStore);
  readonly productStore = inject(ProductStore);
  private readonly storeConfig = inject(StoreConfigService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly doc = inject(DOCUMENT);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly desktopQuery = this.doc.defaultView?.matchMedia?.('(min-width: 768px)') ?? null;
  private readonly desktopMedia = signal(this.desktopQuery?.matches ?? true);
  private readonly watchDesktop = this.listenDesktopViewport();
  readonly isSearchOpen = signal(false);

  /** Ruta actual (sin query ni hash) para distinguir storefront de plataforma. */
  private readonly currentPath = signal(this.readPath(this.router.url));
  private readonly navigation = this.router.events
    .pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef),
    )
    .subscribe((event) => {
      this.currentPath.set(this.readPath(event.urlAfterRedirects));
      this.isSearchOpen.set(false);
    });

  readonly isStorefront = computed(() => /^tienda(?:\/|$)/.test(this.currentPath()));
  readonly isDesktopNav = this.desktopMedia.asReadonly();
  /** Tienda activa (de la URL); los enlaces del storefront la incluyen. */
  readonly storeId = computed(() =>
    this.isStorefront() ? (this.productStore.storeId() ?? '') : '',
  );
  readonly store = this.productStore.store;
  readonly canToggleTheme = computed(() => {
    if (!this.isStorefront()) return true;
    const origin = this.store()?.personalizationOrigin;
    return !origin?.tema || origin.tema === 'defecto';
  });
  readonly brandName = computed(() =>
    this.isStorefront()
      ? this.store()?.name || this.storeConfig.companyInfo().name
      : this.storeConfig.companyInfo().name,
  );
  readonly brandLogo = computed(() =>
    this.isStorefront() ? (this.store()?.logoUrl ?? null) : null,
  );
  readonly isCompanyOwner = computed(() => isCompanyOwnerRole(this.authStore.user()?.role));
  readonly homeLink = computed(() =>
    this.isStorefront() && this.storeId()
      ? ['/tienda', this.storeId()]
      : this.isCompanyOwner()
        ? ['/app/empresa/inicio']
        : ['/'],
  );
  readonly companyWorkspaceLink = ['/app/empresa/inicio'];
  readonly shopLink = computed(() =>
    this.isStorefront() && this.storeId() ? ['/tienda', this.storeId(), 'shop'] : ['/'],
  );
  readonly wishlistLink = computed(() =>
    this.isStorefront() && this.storeId() ? ['/tienda', this.storeId(), 'wishlist'] : ['/'],
  );
  get companyInfo() {
    return this.storeConfig.companyInfo();
  }
  isMobileMenuOpen = signal(false);
  // main.ts ya resolvió la preferencia antes del bootstrap (R-UX-3).
  isDarkMode = signal(
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );
  private readonly scrollTopTolerance = 1;
  private readonly scrollDelta = 2;
  private lastScrollY = typeof window !== 'undefined' ? Math.max(0, window.scrollY) : 0;
  readonly isScrolled = signal(this.lastScrollY > this.scrollTopTolerance);

  scroll(): void {
    const currentY = typeof window !== 'undefined' ? Math.max(0, window.scrollY) : 0;

    if (currentY <= this.scrollTopTolerance) {
      this.lastScrollY = currentY;
      this.setHeaderHidden(false);
      return;
    }

    const delta = currentY - this.lastScrollY;
    if (Math.abs(delta) < this.scrollDelta) return;
    this.lastScrollY = currentY;
    this.setHeaderHidden(delta > 0);
  }

  private setHeaderHidden(hidden: boolean): void {
    this.isScrolled.set(hidden);
    if (hidden) {
      this.isMobileMenuOpen.set(false);
      this.isSearchOpen.set(false);
    }
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update((open) => !open);
    if (this.isMobileMenuOpen()) this.isSearchOpen.set(false);
  }

  onEscape(): void {
    if (!this.isMobileMenuOpen()) return;
    this.isMobileMenuOpen.set(false);
    this.hostRef.nativeElement
      .querySelector<HTMLButtonElement>('button[aria-controls="mobile-menu"]')
      ?.focus();
  }

  toggleSearch(): void {
    this.isSearchOpen.update((open) => !open);
    if (this.isSearchOpen()) this.isMobileMenuOpen.set(false);
  }

  private listenDesktopViewport(): void {
    const query = this.desktopQuery;
    if (!query) return;
    const onChange = (event: MediaQueryListEvent) => this.desktopMedia.set(event.matches);
    query.addEventListener?.('change', onChange);
    this.destroyRef.onDestroy(() => query.removeEventListener?.('change', onChange));
  }

  toggleTheme() {
    this.isDarkMode.update((prev) => !prev);
    document.documentElement.classList.toggle('dark', this.isDarkMode());
    localStorage.setItem('ecom_theme', this.isDarkMode() ? 'dark' : 'light');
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
