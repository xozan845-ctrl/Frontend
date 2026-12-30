import { Component, computed, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product, ProductStore } from '../../../shop/public-api';
import { ReviewsStore } from '@domains/storefront/public-api';
import { ProductCardComponent } from '../../../shop/public-ui';
import { CartStore } from '../../../cart/public-api';
import { WishlistStore } from '../../../wishlist/public-api';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { ScrollRevealDirective } from '@shared/directives/scroll-reveal.directive';
import { injectSeoCleanup } from '@core/services/seo/seo.service';
import { hasVisibleMediaBackground } from '@core/models/media-background.model';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { MediaBackgroundComponent } from '@shared/ui/media-background/media-background.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    ProductCardComponent,
    SkeletonLoaderComponent,
    ScrollRevealDirective,
    EmptyStateComponent,
    AppCurrencyPipe,
    MediaBackgroundComponent,
  ],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  readonly productStore = inject(ProductStore);
  readonly cartStore = inject(CartStore);
  private readonly wishlistStore = inject(WishlistStore);
  private readonly reviewsStore = inject(ReviewsStore);
  private readonly seoService = injectSeoCleanup();

  readonly store = this.productStore.store;
  readonly visibleSections = this.productStore.visibleSections;
  readonly about = this.productStore.about;
  readonly logoUrl = this.productStore.logoUrl;
  readonly heroView = this.productStore.heroView;
  readonly heroHasMedia = computed(
    () =>
      hasVisibleMediaBackground(this.productStore.background()) ||
      hasVisibleMediaBackground(this.productStore.backgroundMobile()),
  );
  private readonly featuredProducts = this.productStore.featuredProducts;
  private readonly allProducts = this.productStore.products;
  readonly visibleCategories = this.productStore.visibleCategories;
  readonly policyBlocks = this.productStore.policyBlocks;
  readonly socialLinks = this.productStore.socialLinks;
  readonly contactDescription = computed(() => this.store()?.description?.trim() ?? '');
  readonly contactEmail = computed(() => this.store()?.contactEmail?.trim() ?? '');
  readonly contactPhone = computed(() => this.store()?.contactPhone?.trim() ?? '');
  readonly contactAddress = computed(() => this.store()?.address?.trim() ?? '');
  readonly contactLocation = computed(() =>
    [this.store()?.city?.trim(), this.store()?.department?.trim(), this.store()?.country?.trim()]
      .filter((value): value is string => Boolean(value))
      .join(', '),
  );
  readonly contactWhatsAppUrl = computed(() => {
    const digits = this.contactPhone().replace(/\D/g, '');
    return digits.length >= 7 ? `https://wa.me/${digits}` : '';
  });
  readonly hasContact = computed(() =>
    Boolean(
      this.contactEmail() || this.contactPhone() || this.contactAddress() || this.contactLocation(),
    ),
  );

  /** Tienda activa (de la URL) para enlaces store-scoped. */
  readonly storeId = computed(() => this.productStore.storeId() ?? '');

  readonly contactVisible = computed(
    () => Boolean(this.contactDescription()) || this.hasContact() || this.socialLinks().length > 0,
  );

  /** Datos que consume la tarjeta presentacional (R-SO-6). */
  readonly featuredCards = computed(() =>
    this.featuredProducts().map((product) => this.toCard(product)),
  );

  readonly heroFeatured = computed(() => this.featuredCards()[0] ?? null);
  readonly heroSecondary = computed(() => this.featuredCards()[1] ?? null);

  readonly offerCards = computed(() =>
    this.allProducts()
      .slice(0, 8)
      .map((product) => this.toCard(product)),
  );

  readonly showEmptyProducts = computed(
    () =>
      !this.productStore.loading() && !this.productStore.error() && this.allProducts().length === 0,
  );

  private readonly syncSeo = effect(() => {
    const store = this.store();
    if (!store) return;
    this.seoService.setPage(
      store.seoTitle?.trim() || store.name,
      store.seoDescription?.trim() || store.description,
      undefined,
      store.seoImageUrl ?? undefined,
      store.name,
    );
  });

  private toCard(product: Product) {
    return {
      product,
      isInWishlist: this.wishlistStore.isInWishlist(product.id),
      avgRating: this.reviewsStore.getAverageRating(product.itemId ?? product.id),
      reviewCount: this.reviewsStore.getReviewsByProductId(product.itemId ?? product.id).length,
    };
  }

  onAddToCart(product: Product) {
    this.cartStore.addItem(product);
  }

  onToggleWishlist(product: Product) {
    this.wishlistStore.toggle(product);
  }

  retryLoad() {
    this.productStore.reload();
  }
}
export default HomeComponent;
