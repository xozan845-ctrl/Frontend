import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import type {
  PublishVendorOfferInput,
  VendorOffer,
  VendorOfferPage,
} from '../models/vendor-offer.model';

/** Puerto de ofertas del vendedor (Core Engine, `/vendedores`). */
export interface VendorOfferRepository {
  /** Ofertas del vendedor autenticado (GET /vendedores/me/ofertas). */
  listOffers(page: number, limit: number): Observable<VendorOfferPage>;
  /** Actualiza el precio de reventa y opcionalmente la participación empresarial
   * (PATCH /vendedores/productos/:id). */
  updatePrice(
    offerId: string,
    salePrice: number,
    participacionEmpresaPorcentaje?: number | null,
  ): Observable<VendorOffer>;
  /** Publica un item del catálogo como oferta (POST /vendedores/productos). */
  publishOffer(input: PublishVendorOfferInput): Observable<VendorOffer>;
}

export const VENDOR_OFFER_REPOSITORY = new InjectionToken<VendorOfferRepository>(
  'VendorOfferRepository',
);
