import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthStore, isCompanyOwnerRole } from '../../features/domains/session/public-api';
import { CartStore, CartUiStore } from '../../features/applications/cart/public-api';
import { ProductStore } from '../../features/applications/shop/public-api';
import { WishlistStore } from '../../features/applications/wishlist/public-api';
import { StoreConfigService } from '../../core/services/store-config/store-config.service';
import { FloatingSupportComponent } from '../../shared/ui/floating-support/floating-support.component';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, CommonModule, FloatingSupportComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
  host: {
    '(window:scroll)': 'scroll()',
    '[class.header-hidden]': 'isScrolled()',
    '[attr.inert]': "isScrolled() ? '' : null",
  },
})
export class Header {
  readonly compact = input(false);
  readonly authStore = inject(AuthStore);
  readonly cartStore = inject(CartStore);
  readonly cartUiStore = inject(CartUiStore);
  readonly wishlistStore = inject(WishlistStore);
  readonly productStore = inject(ProductStore);
  private readonly storeConfig = inject(StoreConfigService);

  /** Tienda activa (de la URL); los enlaces del storefront la incluyen. */
  readonly storeId = computed(() => this.productStore.storeId() ?? '');
  readonly isCompanyOwner = computed(() => isCompanyOwnerRole(this.authStore.user()?.role));
  readonly homeLink = computed(() =>
    this.isCompanyOwner()
      ? ['/app/empresa/inicio']
      : this.storeId()
        ? ['/tienda', this.storeId()]
        : ['/'],
  );
  readonly companyWorkspaceLink = ['/app/empresa/inicio'];
  readonly shopLink = computed(() =>
    this.storeId() ? ['/tienda', this.storeId(), 'shop'] : ['/'],
  );
  readonly wishlistLink = computed(() =>
    this.storeId() ? ['/tienda', this.storeId(), 'wishlist'] : ['/'],
  );
  get companyInfo() {
    return this.storeConfig.companyInfo();
  }
  isMobileMenuOpen = signal(false);
  // main.ts ya resolvió la preferencia antes del bootstrap (R-UX-3).
  isDarkMode = signal(
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );
  readonly isScrolled = signal(typeof window !== 'undefined' && window.scrollY > 1);

  scroll(): void {
    // La tolerancia evita parpadeos por redondeo y rebote en el borde superior.
    const scrolled = window.scrollY > 1;
    this.isScrolled.set(scrolled);
    if (scrolled) this.isMobileMenuOpen.set(false);
  }

  toggleTheme() {
    this.isDarkMode.update((prev) => !prev);
    document.documentElement.classList.toggle('dark', this.isDarkMode());
    localStorage.setItem('ecom_theme', this.isDarkMode() ? 'dark' : 'light');
  }
}
