/**
 * API de aplicación pública de `products` para dominios consumidores.
 * Expone el storefront y el catálogo administrable; no importar sus rutas
 * internas desde otro dominio.
 */
export type { Product, ProductVariant } from '../../domains/storefront/public-api';
export type { Store } from '../../domains/storefront/public-api';
export { ProductStore } from '../../domains/storefront/public-api';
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
} from '../../domains/storefront/public-api';
export type {
  StorePolicies,
  StoreSection,
  StoreSectionType,
  StoreSocialLink,
  StoreSocialNetwork,
  StoreTemplate,
  StoreTheme,
  StoreThemeFont,
  StoreThemeMode,
} from '../../domains/storefront/public-api';
export { CatalogProductsStore } from './state/catalog-product/catalog-product.store';
export {
  CATALOG_PRODUCT_REPOSITORY,
  CatalogProductService,
  adaptCatalogProductFromBackend,
  type BackendCatalogProductDTO,
  type CatalogProduct,
  type CatalogProductFilters,
  type CatalogProductPage,
  type CatalogProductStatus,
  type CatalogProductRepository,
  type CreateCatalogProductData,
  type UpdateCatalogProductData,
} from '../../domains/catalog/public-api';
