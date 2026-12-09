import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CreatePayablePayload, PayableRecord } from '../models/payables.model';

/** Contrato HTTP de cuentas por pagar (`/comercio/cuentas-por-pagar`). */
export interface PayablesRepository {
  listPayables(): Observable<PayableRecord[]>;
  createPayable(payload: CreatePayablePayload): Observable<PayableRecord>;
  payPayable(id: string): Observable<PayableRecord>;
  removePayable(id: string): Observable<void>;
}

/** Token de inyección del repositorio de cuentas por pagar. */
export const PAYABLES_REPOSITORY = new InjectionToken<PayablesRepository>('PAYABLES_REPOSITORY');
