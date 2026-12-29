import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import {
  adaptPedidoFromBackend,
  adaptPedidosFromBackend,
} from '../../adapters/pedido/pedido.adapter';
import { Pedido } from '../../models/pedido.model';
import { PedidoRepository } from '../../repositories/pedido.repository';

/** Pedidos de logística de campo (`/field/pedidos`). */
@Injectable({ providedIn: 'root' })
export class PedidoService implements PedidoRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiConfig.endpoints.field}/pedidos`;

  list(): Observable<Pedido[]> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptPedidosFromBackend(response)),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los pedidos.'))),
      ),
    );
  }

  changeStatus(id: string, status: string, reason?: string): Observable<Pedido> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}/estado`, {
        estado: status,
        ...(reason ? { motivo: reason } : {}),
      })
      .pipe(
        map((response) => {
          const pedido = adaptPedidoFromBackend(unwrapApiSingleResponse(response));
          if (!pedido) throw new Error('No se pudo interpretar el pedido.');
          return pedido;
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
