import { Component, DestroyRef, inject, signal, effect, computed, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import {
  CartStore,
  ProductStore,
  ReviewsStore,
  WishlistStore,
  type Product,
} from '@domains/storefront/public-api';
import type { QuickViewProduct } from '@shared/ui/quick-view-modal/quick-view-modal.types';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { SearchAutocompleteComponent } from '../search-autocomplete/search-autocomplete.component';
import { QuickViewModalComponent } from '@shared/ui/quick-view-modal/quick-view-modal.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { ScrollRevealDirective } from '@shared/directives/scroll-reveal.directive';
import { injectSeoCleanup } from '@core/services/seo/seo.service';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    ProductCardComponent,
    SkeletonLoaderComponent,
    SearchAutocompleteComponent,
    QuickViewModalComponent,
    EmptyStateComponent,
    ScrollRevealDirective,
  ],
  templateUrl: './product-list.component.html',
})
export class ProductListComponent {
  readonly productStore = inject(ProductStore);
  readonly cartStore = inject(CartStore);
  private readonly wishlistStore = inject(WishlistStore);
  private readonly reviewsStore = inject(ReviewsStore);
  private readonly route = inject(ActivatedRoute);
  private readonly seoService = injectSeoCleanup();
  private readonly destroyRef = inject(DestroyRef);

  /** Tienda activa, enlazada desde la URL (`/tienda/:storeId`, `R-AR-12`). */
  readonly storeId = input<string>('');

  // Delegar señales computadas y de estado a ProductStore
  /** Ficha de la tienda pública (`GET /tiendas/:id`), cargada por el resolver. */
  readonly store = this.productStore.store;
  readonly categories = this.productStore.categories;
  readonly selectedCategory = this.productStore.selectedCategory;
  readonly sortOption = this.productStore.sortOption;
  readonly priceMin = this.productStore.priceMin;
  readonly priceMax = this.productStore.priceMax;
  readonly currentPage = this.productStore.currentPage;
  readonly filteredProducts = this.productStore.filteredProducts;
  readonly paginatedProducts = this.productStore.paginatedProducts;
  readonly totalPages = this.productStore.totalPages;

  quickViewProduct = signal<Product | null>(null);

  /** Datos que consumen las piezas presentacionales (R-SO-6). */
  readonly cardVms = computed(() => this.paginatedProducts().map((p) => this.toCard(p)));

  readonly quickViewVm = computed(() => {
    const product = this.quickViewProduct();
    return product ? this.toCard(product) : null;
  });

  private toCard(product: Product) {
    return {
      product,
      isInWishlist: this.wishlistStore.isInWishlist(product.id),
      avgRating: this.reviewsStore.getAverageRating(product.itemId ?? product.id),
      reviewCount: this.reviewsStore.getReviewsByProductId(product.itemId ?? product.id).length,
    };
  }

  onToggleWishlist(product: QuickViewProduct) {
    this.wishlistStore.toggle(product as Product);
  }

  sortOptions = [
    { value: 'default', label: 'Relevancia' },
    { value: 'price-asc', label: 'Precio: Menor a Mayor' },
    { value: 'price-desc', label: 'Precio: Mayor a Menor' },
    { value: 'name-asc', label: 'Nombre: A - Z' },
    { value: 'name-desc', label: 'Nombre: Z - A' },
  ];

  // Única fuente del título del catálogo: se recalcula al cambiar de categoría
  // (incluido el `?cat=` inicial). Antes `ngOnInit` lo sobrescribía con el genérico.
  private readonly syncCategorySeo = effect(() => {
    const cat = this.selectedCategory();
    const store = this.store();
    const storeName = store?.name?.trim() || 'Catálogo';
    const title =
      cat === 'All'
        ? store?.seoTitle?.trim() || `${storeName} — Catálogo`
        : `${cat} — ${storeName}`;
    this.seoService.setPage(
      title,
      store?.seoDescription?.trim() ||
        store?.description?.trim() ||
        'Explora todo nuestro catálogo editorial de tecnología.',
      undefined,
      store?.seoImageUrl ?? undefined,
      store?.name,
    );
  });

  private readonly applyCategoryParam = this.route.queryParams
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((params) => {
      // El storefront ya lo cargó `storefrontResolver` antes de activar la ruta.
      // Support ?cat= query param from search autocomplete
      if (params['cat']) {
        const cat = params['cat'];
        const matched = this.categories().find((c) => c.toLowerCase() === cat.toLowerCase());
        if (matched) this.productStore.setSelectedCategory(matched);
      }
    });

  onCategoryChange(cat: string) {
    this.productStore.setSelectedCategory(cat);
  }

  onSortChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    this.productStore.setSortOption(value);
  }

  onPriceInput(type: 'min' | 'max', event: Event) {
    const value = (event.target as HTMLInputElement).value;
    const num = value ? parseFloat(value) : null;
    if (type === 'min') this.productStore.setPriceMin(num);
    else this.productStore.setPriceMax(num);
  }

  addToCart(product: QuickViewProduct) {
    this.cartStore.addItem(product as Product);
  }

  openQuickView(product: Product) {
    this.quickViewProduct.set(product);
  }

  retryLoad = (): void => {
    this.productStore.reload();
  };

  clearFilters = (): void => {
    this.productStore.clearFilters();
  };

  goToPage(page: number) {
    this.productStore.setPage(page);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  }

  readonly pageNumbers = computed<number[]>(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push(-1); // ellipsis

      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);
      for (let i = start; i <= end; i++) pages.push(i);

      if (current < total - 2) pages.push(-1); // ellipsis
      pages.push(total);
    }
    return pages;
  });
}
export default ProductListComponent;
