import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptClientFromBackend,
  adaptClientsFromBackend,
} from '../../adapters/vendor/vendor.adapter';
import { PosClient, CreateClientPayload } from '../../models/vendor-order.model';
import { ClientRepository } from '../../repositories/client.repository';

/**
 * Cartera de clientes del vendedor sobre el contrato real de comercio
 * (`GET/POST /comercio/clientes`, alcance de tienda para el personal con
 * `ordenes.leer`). Respuestas normalizadas con el adapter tolerante (`R-C-3`).
 */
@Injectable({
  providedIn: 'root',
})
export class ClientService implements ClientRepository {
  private readonly http = inject(HttpClient);
  private readonly clientsEndpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.commerceClients}`;

  searchClients(query: string): Observable<PosClient[]> {
    if (!environment.apiUrl) return this.missingApiUrl();
    const needle = this.normalize(query);

    return this.http.get<unknown>(this.clientsEndpoint).pipe(
      map((response) =>
        adaptClientsFromBackend(response).filter(
          (client) =>
            !needle ||
            [client.name, client.code, client.phone, client.email].some((field) =>
              this.normalize(field).includes(needle),
            ),
        ),
      ),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los clientes.'))),
      ),
    );
  }

  createClient(payload: CreateClientPayload): Observable<PosClient> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(this.clientsEndpoint, {
        name: payload.name,
        phone: payload.phone,
        email: payload.email,
      })
      .pipe(
        map((response) => adaptClientFromBackend(response)),
        map((client) => {
          if (!client) throw new Error('No se pudo interpretar el cliente creado.');
          return client;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear el cliente.'))),
        ),
      );
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .trim();
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
