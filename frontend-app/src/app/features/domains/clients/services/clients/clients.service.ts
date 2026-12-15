import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import {
  adaptClientFromBackend,
  adaptClientsFromBackend,
  clientToPayload,
  clientsImportToPayload,
} from '../../adapters/clients/clients-api.adapter';
import type {
  ClientImportResult,
  ClientImportRow,
  ClientRecord,
  CreateClientPayload,
} from '../../models/client.model';
import type { ClientsRepository } from '../../repositories/clients.repository';

/** Adaptador HTTP de clientes contra `/comercio/clientes`. */
@Injectable({ providedIn: 'root' })
export class ClientsService implements ClientsRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.commerceClients}`;

  listClients(): Observable<ClientRecord[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptClientsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los clientes.')),
    );
  }

  createClient(payload: CreateClientPayload): Observable<ClientRecord> {
    return this.http.post<unknown>(this.endpoint, clientToPayload(payload)).pipe(
      map((response) => this.requireClient(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar el cliente.')),
    );
  }

  importClients(rows: readonly ClientImportRow[]): Observable<ClientImportResult> {
    return this.http.post<unknown>(`${this.endpoint}/importar`, clientsImportToPayload(rows)).pipe(
      map((response) => this.requireImport(response)),
      catchError((error) => this.fail(error, 'No se pudieron importar los clientes.')),
    );
  }

  private requireClient(response: unknown): ClientRecord {
    const client = adaptClientFromBackend(response);
    if (!client) throw new Error('No se pudo interpretar el cliente.');
    return client;
  }

  private requireImport(response: unknown): ClientImportResult {
    const payload = unwrapApiSingleResponse<Record<string, unknown>>(response);
    if (!payload) {
      throw new Error('No se pudo interpretar la importación.');
    }
    return {
      imported: Number(payload['imported']) || 0,
      skipped: Number(payload['skipped']) || 0,
      errors: Array.isArray(payload['errors'])
        ? payload['errors'].filter((item): item is string => typeof item === 'string')
        : [],
    };
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
