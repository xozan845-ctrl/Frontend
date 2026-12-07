import type { CatalogProductImage } from '../../../catalog/public-api';

/** Estado de imágenes del producto seleccionado. */
export interface CompanyImageState {
  selectedProductId: string | null;
  images: CatalogProductImage[];
  uploading: boolean;
  saving: boolean;
  error: string | null;
}
