import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type {
  ClientImportResult,
  ClientImportRow,
  ClientRecord,
  CreateClientPayload,
} from '../models/client.model';

/** Contrato HTTP de clientes (`/comercio/clientes`). */
export interface ClientsRepository {
  listClients(): Observable<ClientRecord[]>;
  createClient(payload: CreateClientPayload): Observable<ClientRecord>;
  importClients(rows: readonly ClientImportRow[]): Observable<ClientImportResult>;
}

/** Token de inyección del repositorio de clientes. */
export const CLIENTS_REPOSITORY = new InjectionToken<ClientsRepository>('CLIENTS_REPOSITORY');
