/** API pública del dominio de storefront: productos, carrito, wishlist y reseñas. */
export type { CartItem, CartSnapshot } from './models/cart.model';
export type { CatalogEntry } from './models/catalog-entry.model';
export type { MockItem } from './models/mock-item.model';
export type { Product, ProductVariant } from './models/product.model';
export type { CreateReviewInput, Review, ReviewPage } from './models/review.model';
export type {
  Store,
  StorePersonalizationOrigin,
  StorePersonalizationSource,
  StorePolicies,
  StoreSection,
  StoreSectionType,
  StoreSocialLink,
  StoreSocialNetwork,
  StoreTemplate,
  StoreTheme,
  StoreThemeFont,
  StoreThemeMode,
} from './models/store.model';
export { CART_REPOSITORY, type CartRepository } from './repositories/cart.repository';
export {
  PRODUCT_REPOSITORY,
  type ProductRepository,
  type Storefront,
} from './repositories/product.repository';
export { CartService } from './services/cart/cart.service';
export { ProductService } from './services/product/product.service';
export { CartStore } from './state/cart/cart.store';
export { ProductStore } from './state/product/product.store';
export { ReviewsStore } from './state/reviews/reviews.store';
export { REVIEW_REPOSITORY, type ReviewRepository } from './repositories/review.repository';
export { ReviewsService } from './services/reviews/reviews.service';
export { WishlistStore } from './state/wishlist/wishlist.store';
export type { CartState, CartUiState, OrderState } from './state/cart/cart.state';
export type {
  ProductState,
  RecentlyViewedState,
  ReviewsState,
} from './state/product/product.state';
export type { WishlistState } from './state/wishlist/wishlist.state';
export {
  FILTER_CATEGORIES,
  PRODUCT_CATEGORIES,
  type ProductCategory,
} from './constants/categories.constants';
export { adaptCartFromBackend } from './adapters/cart/cart.adapter';
export {
  adaptProductFromBackend,
  adaptStoreFromBackend,
  normalizeStorePersonalizationOrigin,
  normalizeStorePolicies,
  normalizeStoreSections,
  normalizeStoreSocials,
  normalizeStoreTemplate,
  normalizeStoreTheme,
} from './adapters/product/product.adapter';
export {
  DEFAULT_STORE_SECTIONS,
  DEFAULT_STORE_SECTION_LIST,
  DEFAULT_STORE_THEME,
  EMPTY_STORE_POLICIES,
  STORE_FONT_FAMILIES,
  STORE_SECTION_TYPES,
  STORE_SOCIAL_ICONS,
  STORE_SOCIAL_NETWORKS,
  STORE_TEMPLATES,
  STORE_THEME_CSS_VARS,
  STORE_THEME_FONTS,
  STORE_THEME_MODES,
  isExternalStoreUrl,
  isSafeStoreUrl,
  isStoreHexColor,
} from './constants/storefront.constants';
