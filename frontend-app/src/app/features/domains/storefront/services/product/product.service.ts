import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { adaptStorefrontFromBackend } from '../../adapters/product/product.adapter';
import { ProductRepository, Storefront } from '../../repositories/product.repository';

@Injectable({
  providedIn: 'root',
})
export class ProductService implements ProductRepository {
  private readonly http = inject(HttpClient);
  private readonly storefrontEndpoint = environment.apiConfig.endpoints.storefront;

  /**
   * Storefront de una tienda: `GET /tiendas/:storeId` → `{ tienda, ofertas }`.
   * La tienda llega por URL (multi-tienda); no se fija en configuración.
   *
   * Las ofertas traen nombre, precio, stock y SKU. La descripción/categoría se
   * enriquecen best-effort desde `/catalog/items`; si el catálogo falla, la
   * tienda sigue cargando con categoría `General`.
   */
  getStorefront(storeId: string): Observable<Storefront> {
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }

    return this.http
      .get<unknown>(`${environment.apiUrl}${this.storefrontEndpoint}/${storeId}`)
      .pipe(
        switchMap((storefront) =>
          this.http
            .get<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.products}`, {
              params: { tipo: 'producto', enriquecido: 'true' },
            })
            .pipe(
              catchError(() => of(null)),
              map((catalog) => adaptStorefrontFromBackend(storefront, catalog)),
            ),
        ),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo cargar la tienda.'))),
        ),
      );
  }
}
