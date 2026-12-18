import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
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
   * La respuesta pública viene envuelta en `{ data, meta }`. Las ofertas traen
   * nombre, precio, stock, SKU, imagen y atributos públicos. No se consulta
   * `/catalog/items` porque el catálogo maestro no está disponible para el
   * comprador (403); la descripción/categoría se toman de `atributos` cuando
   * existen, con fallback a `SKU <sku>` y `General`.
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
        map((response) => adaptStorefrontFromBackend(response)),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo cargar la tienda.'))),
        ),
      );
  }
}
