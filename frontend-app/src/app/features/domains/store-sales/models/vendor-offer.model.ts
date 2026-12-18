/** Oferta del vendedor (`GET /vendedores/me/ofertas`, `PATCH /vendedores/productos/:id`). */
export interface VendorOffer {
  id: string;
  storeId: string;
  productId: string;
  sku: string;
  productName: string;
  /** Precio base del negocio principal en córdobas. */
  basePrice: number;
  /** Precio de reventa de la tienda en córdobas. */
  salePrice: number;
  stock: number;
  status: string;
  /** ISO 8601 UTC; cadena vacía si el backend no la envía. */
  createdAt: string;
}

/** Página de ofertas del vendedor (`PaginaOfertasResponseDto`). */
export interface VendorOfferPage {
  items: VendorOffer[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

/** Cambio de precio de reventa (`PATCH /vendedores/productos/:id`). */
export interface UpdateOfferPriceData {
  offerId: string;
  salePrice: number;
}

/** Alta de oferta del vendedor (`POST /vendedores/productos`). */
export interface PublishVendorOfferInput {
  itemId: string;
  salePrice: number;
  currency: string;
}
