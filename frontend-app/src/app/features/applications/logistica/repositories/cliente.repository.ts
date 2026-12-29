import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ClienteLogistico } from '../models/cliente.model';

/** Puerto de clientes de logística de campo (`/field/clientes`). */
export interface ClienteRepository {
  list(): Observable<ClienteLogistico[]>;
}

export const CLIENTE_REPOSITORY = new InjectionToken<ClienteRepository>('ClienteRepository');
