import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { AuthStore } from '@domains/session/public-api';
import {
  adaptVendorOfferFromBackend,
  adaptVendorOfferPageFromBackend,
} from '../../adapters/vendor/vendor.adapter';
import type {
  PublishVendorOfferInput,
  VendorOffer,
  VendorOfferPage,
} from '../../models/vendor-offer.model';
import { VendorOfferRepository } from '../../repositories/vendor-offer.repository';

/**
 * Ofertas del vendedor (`GET /vendedores/me/ofertas`,
 * `PATCH /vendedores/productos/:id`). Normaliza con el adapter tolerante
 * (`R-C-3`) y traduce los errores del backend (`R-AR-9`).
 */
@Injectable({
  providedIn: 'root',
})
export class VendorOfferService implements VendorOfferRepository {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);
  private readonly vendorEndpoint = environment.apiConfig.endpoints.vendor;

  listOffers(page: number, limit: number): Observable<VendorOfferPage> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .get<unknown>(`${environment.apiUrl}${this.vendorEndpoint}/me/ofertas`, {
        params: { pagina: page, limite: limit },
      })
      .pipe(
        map((response) => adaptVendorOfferPageFromBackend(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar tus ofertas.'))),
        ),
      );
  }

  updatePrice(
    offerId: string,
    salePrice: number,
    participacionEmpresaPorcentaje?: number | null,
  ): Observable<VendorOffer> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const body: Record<string, unknown> = { precio_venta: salePrice.toFixed(2) };
    if (participacionEmpresaPorcentaje !== undefined) {
      body['participacion_empresa_porcentaje'] = participacionEmpresaPorcentaje;
    }
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.vendorEndpoint}/productos/${encodeURIComponent(offerId)}`,
        body,
      )
      .pipe(
        map((response) => adaptVendorOfferFromBackend(response)),
        map((offer) => {
          if (!offer) throw new Error('No se pudo interpretar la oferta actualizada.');
          return offer;
        }),
        catchError((error: unknown) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudo actualizar el precio de reventa.')),
          ),
        ),
      );
  }

  publishOffer(input: PublishVendorOfferInput): Observable<VendorOffer> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const storeId = this.auth.user()?.storeId;
    if (!storeId) {
      return throwError(() => new Error('No hay una tienda asignada para publicar el producto.'));
    }

    return this.http
      .post<unknown>(`${environment.apiUrl}${this.vendorEndpoint}/productos`, {
        item_id: input.itemId,
        tienda_id: storeId,
        precio_venta: input.salePrice.toFixed(2),
        moneda: input.currency.toUpperCase(),
      })
      .pipe(
        map((response) => adaptVendorOfferFromBackend(response)),
        map((offer) => {
          if (!offer) throw new Error('No se pudo interpretar la oferta publicada.');
          return offer;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo publicar la oferta.'))),
        ),
      );
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
