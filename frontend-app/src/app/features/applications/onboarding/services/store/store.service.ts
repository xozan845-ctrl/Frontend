import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { Store } from '../../../shop/public-api';
import { OfferDraft, StoreDraft } from '../../models/store-wizard.model';
import { StoreRepository } from '../../repositories/store.repository';
import { adaptStoreFromBackend } from '../../adapters/store/store.adapter';

const MOCK_STORE: Store = {
  id: 'tienda-demo',
  vendorId: 'vendedor-demo',
  name: 'Mi Tienda',
  description: 'Tienda creada en modo demo.',
};

@Injectable({
  providedIn: 'root',
})
export class StoreService implements StoreRepository {
  private readonly http = inject(HttpClient);
  private readonly vendorEndpoint = environment.apiConfig.endpoints.vendor;

  createStore(draft: StoreDraft): Observable<Store> {
    if (this.isMock()) return of(MOCK_STORE).pipe(delay(400));
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(`${environment.apiUrl}${this.vendorEndpoint}/tienda`, {
        nombre: draft.name,
        descripcion: draft.description,
      })
      .pipe(
        map((response) => adaptStoreFromBackend(response)),
        map((store) => {
          if (!store) throw new Error('No se pudo interpretar la tienda creada.');
          return store;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear la tienda.'))),
        ),
      );
  }

  getMyStore(): Observable<Store | null> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http.get<unknown>(`${environment.apiUrl}${this.vendorEndpoint}/me/tienda`).pipe(
      map((response) => adaptStoreFromBackend(response)),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) return of<Store | null>(null);
        return throwError(() => new Error(toUserMessage(error, 'No se pudo cargar tu tienda.')));
      }),
    );
  }

  publishOffer(storeId: string, offer: OfferDraft): Observable<void> {
    if (this.isMock()) return of(undefined).pipe(delay(200));
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(`${environment.apiUrl}${this.vendorEndpoint}/productos`, {
        tienda_id: storeId,
        item_id: offer.productId,
        item_type: 'producto',
        precio_venta: offer.salePrice.toFixed(2),
      })
      .pipe(
        map(() => undefined),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo publicar el producto.'))),
        ),
      );
  }

  updateLogo(storeId: string, logoObjectId: string | null): Observable<Store> {
    if (this.isMock()) return of({ ...MOCK_STORE, id: storeId }).pipe(delay(250));
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(`${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}/logo`, {
        logo_objeto_id: logoObjectId,
      })
      .pipe(
        map((response) => adaptStoreFromBackend(response)),
        map((store) => {
          if (!store) throw new Error('No se pudo interpretar la tienda actualizada.');
          return store;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar el logo.'))),
        ),
      );
  }

  private isMock(): boolean {
    return environment.apiConfig?.dataSource === 'mock';
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
