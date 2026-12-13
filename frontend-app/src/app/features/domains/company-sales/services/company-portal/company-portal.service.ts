import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import type { OrderResponse } from '../../../orders/public-api';
import { adaptCompanyOrdersFromBackend } from '../../adapters/company-order/company-order.adapter';
import { adaptCompanyOrderFromBackend } from '../../adapters/company-order/company-order.adapter';
import { adaptCompanySalesAccountFromBackend } from '../../adapters/company-sales/company-sales.adapter';
import {
  adaptCompanyStoreFromBackend,
  adaptCompanyStoresFromBackend,
} from '../../adapters/company-store/company-store.adapter';
import type { CreateCompanyOrderPayload } from '../../models/company-sale.model';
import { CompanySalesAccount } from '../../models/company-sales.model';
import { CompanyStore, CreateCompanyStoreData } from '../../models/company-store.model';
import {
  CompanyOrderFilters,
  CompanyPortalRepository,
} from '../../repositories/company-portal.repository';

/** Portal de empresa: órdenes, ventas/comisiones y tiendas. */
@Injectable({
  providedIn: 'root',
})
export class CompanyPortalService implements CompanyPortalRepository {
  private readonly http = inject(HttpClient);

  orders(filters: CompanyOrderFilters = {}): Observable<OrderResponse[]> {
    if (!environment.apiUrl) return this.missingApiUrl();

    let params = new HttpParams();
    if (filters.storeId) params = params.set('tiendaId', filters.storeId);
    if (filters.status) params = params.set('estado', filters.status);
    if (filters.limit) params = params.set('limite', String(filters.limit));

    return this.http
      .get<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.orders}/empresa`, {
        params,
      })
      .pipe(
        map((response) => adaptCompanyOrdersFromBackend(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar las ventas.'))),
        ),
      );
  }

  sales(): Observable<CompanySalesAccount> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .get<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.companySales}`)
      .pipe(
        map((response) => adaptCompanySalesAccountFromBackend(response)),
        catchError((error: unknown) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudo cargar el estado de cuenta.')),
          ),
        ),
      );
  }

  stores(): Observable<CompanyStore[]> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .get<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.companyStores}`)
      .pipe(
        map((response) => adaptCompanyStoresFromBackend(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar las tiendas.'))),
        ),
      );
  }

  createStore(data: CreateCompanyStoreData): Observable<CompanyStore> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.vendor}/tienda`, {
        nombre: data.name,
        descripcion: data.description ?? '',
      })
      .pipe(
        map((response) => {
          const store = adaptCompanyStoreFromBackend(response);
          if (!store) throw new Error('No se pudo interpretar la tienda creada.');
          return store;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear la tienda.'))),
        ),
      );
  }

  createSale(payload: CreateCompanyOrderPayload): Observable<OrderResponse> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const metodoPago =
      payload.paymentMethod === 'separado'
        ? payload.clientPartId
          ? 'credito'
          : 'otro'
        : payload.paymentMethod === 'paypal'
          ? 'otro'
          : payload.paymentMethod;
    const body = {
      cliente_parte_id: payload.clientPartId ?? null,
      metodo_pago: metodoPago,
      descuento_porcentaje: payload.discountPercent,
      items: payload.items.map((item) => ({
        item_id: item.itemId,
        cantidad: item.quantity,
      })),
    };
    return this.http
      .post<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.orders}/empresa`, body)
      .pipe(
        map((response) => this.requireOrder(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo registrar la venta.'))),
        ),
      );
  }

  private requireOrder(response: unknown): OrderResponse {
    const order = adaptCompanyOrderFromBackend(response);
    if (!order) throw new Error('No se pudo interpretar la venta.');
    return order;
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
