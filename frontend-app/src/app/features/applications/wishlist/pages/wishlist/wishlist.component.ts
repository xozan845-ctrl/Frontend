import { Component, effect, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import {
  CartStore,
  ProductStore,
  ReviewsStore,
  WishlistStore,
  type Product,
} from '@domains/storefront/public-api';
import type { QuickViewProduct } from '@shared/ui/quick-view-modal/quick-view-modal.types';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { StarRatingComponent } from '@shared/ui/star-rating/star-rating.component';
import { QuickViewModalComponent } from '@shared/ui/quick-view-modal/quick-view-modal.component';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { WishlistPageStore } from '../../state/wishlist-page/wishlist-page.store';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';

@Component({
  selector: 'app-wishlist',
  standalone: true,
  imports: [
    RouterLink,
    NgOptimizedImage,
    EmptyStateComponent,
    StarRatingComponent,
    QuickViewModalComponent,
    AppCurrencyPipe,
  ],
  templateUrl: './wishlist.component.html',
})
export class WishlistComponent {
  readonly wishlistStore = inject(WishlistStore);
  private readonly cartStore = inject(CartStore);
  private readonly productStore = inject(ProductStore);
  private readonly reviewsStore = inject(ReviewsStore);
  private readonly pageStore = inject(WishlistPageStore);
  private readonly seoService = injectSeoPage(
    'Lista de deseos',
    'Tus productos favoritos en Quantum Store.',
  );

  /** Tienda activa (de la URL) para enlaces store-scoped. */
  readonly storeId = computed(() => this.productStore.storeId() ?? '');

  quickViewProduct = signal<Product | null>(null);

  private readonly loadReviewSummaries = effect(() => {
    const ids = this.wishlistStore.items().map((product) => product.itemId ?? product.id);
    for (const id of ids) void this.reviewsStore.load(id);
  });

  /** Vista de cada producto para la plantilla (R-PF-4/R-SO-6). */
  readonly wishlistVms = this.pageStore.wishlistVms;

  readonly quickViewVm = computed(() => {
    const product = this.quickViewProduct();
    if (!product) return null;
    const vm = this.wishlistVms().find((item) => String(item.product.id) === String(product.id));
    return vm ? { ...vm, isInWishlist: true } : null;
  });

  addToCart(product: QuickViewProduct): void {
    this.cartStore.addItem(product as Product);
  }

  removeFromWishlist(productId: string | number): void {
    this.wishlistStore.removeItem(productId);
  }

  clearAll(): void {
    this.wishlistStore.items().forEach((p) => this.wishlistStore.removeItem(p.id));
  }

  openQuickView(product: Product): void {
    this.quickViewProduct.set(product);
  }
}

export default WishlistComponent;
