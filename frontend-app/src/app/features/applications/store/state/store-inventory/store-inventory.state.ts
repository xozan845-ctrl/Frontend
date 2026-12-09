import type { CatalogProduct } from '@domains/catalog/public-api';
import type { VendorOffer } from '@domains/store-sales/public-api';

export interface StoreInventoryState {
  offers: VendorOffer[];
  products: CatalogProduct[];
  loading: boolean;
  saving: boolean;
  error: string | null;
}
