import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptOrderFromBackend,
  adaptOrdersFromBackend,
} from '../../adapters/vendor/vendor.adapter';
import { CreateOrderPayload, OrderStatus, VendorOrder } from '../../models/vendor-order.model';
import { VendorOrderRepository } from '../../repositories/vendor-order.repository';

/**
 * Pedidos del vendedor sobre el contrato real de orders-service:
 * `GET /orders/vendedor/mis-ventas`, `POST /orders/vendedor`,
 * `PATCH /orders/:id/estado` y `GET /orders/:id`.
 */
@Injectable({
  providedIn: 'root',
})
export class VendorOrderService implements VendorOrderRepository {
  private readonly http = inject(HttpClient);
  private readonly ordersEndpoint = environment.apiConfig.endpoints.orders;

  listOrders(storeId?: string): Observable<VendorOrder[]> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const path = storeId ? `/tienda/${encodeURIComponent(storeId)}` : '/vendedor/mis-ventas';
    return this.http.get<unknown>(`${environment.apiUrl}${this.ordersEndpoint}${path}`).pipe(
      map((response) => adaptOrdersFromBackend(response)),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los pedidos.'))),
      ),
    );
  }

  getOrder(id: string): Observable<VendorOrder> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .get<unknown>(`${environment.apiUrl}${this.ordersEndpoint}/${encodeURIComponent(id)}`)
      .pipe(
        map((response) => adaptOrderFromBackend(response)),
        map((order) => {
          if (!order) throw new Error('No se pudo interpretar el pedido.');
          return order;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo cargar el pedido.'))),
        ),
      );
  }

  createOrder(payload: CreateOrderPayload): Observable<VendorOrder> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(`${environment.apiUrl}${this.ordersEndpoint}/vendedor`, {
        tipo_orden: 'compra',
        ...(payload.clientId ? { cliente_parte_id: payload.clientId } : {}),
        items: payload.items.map((item) => ({
          oferta_id: item.productId,
          cantidad: item.quantity,
          fulfillment: item.fulfillment,
        })),
      })
      .pipe(
        map((response) => adaptOrderFromBackend(response)),
        map((order) => {
          if (!order) throw new Error('No se pudo interpretar el pedido registrado.');
          return order;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo registrar el pedido.'))),
        ),
      );
  }

  updateStatus(id: string, status: OrderStatus): Observable<VendorOrder> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.ordersEndpoint}/${encodeURIComponent(id)}/estado`,
        { estado: status },
      )
      .pipe(
        map((response) => adaptOrderFromBackend(response)),
        map((order) => {
          if (!order) throw new Error('No se pudo interpretar el pedido actualizado.');
          return order;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar el pedido.'))),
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
