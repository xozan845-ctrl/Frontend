import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptPayableFromBackend,
  adaptPayablesFromBackend,
  payableToPayload,
} from '../../adapters/payables/payables-api.adapter';
import type { CreatePayablePayload, PayableRecord } from '../../models/payables.model';
import type { PayablesRepository } from '../../repositories/payables.repository';

/** Adaptador HTTP de cuentas por pagar contra `/comercio/cuentas-por-pagar`. */
@Injectable({ providedIn: 'root' })
export class PayablesService implements PayablesRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.commercePayables}`;

  listPayables(): Observable<PayableRecord[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptPayablesFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las cuentas por pagar.')),
    );
  }

  createPayable(payload: CreatePayablePayload): Observable<PayableRecord> {
    return this.http.post<unknown>(this.endpoint, payableToPayload(payload)).pipe(
      map((response) => this.requirePayable(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar la cuenta por pagar.')),
    );
  }

  payPayable(id: string): Observable<PayableRecord> {
    return this.http.post<unknown>(`${this.endpoint}/${encodeURIComponent(id)}/pagar`, {}).pipe(
      map((response) => this.requirePayable(response)),
      catchError((error) => this.fail(error, 'No se pudo marcar la cuenta como pagada.')),
    );
  }

  removePayable(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.endpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar la cuenta por pagar.')));
  }

  private requirePayable(response: unknown): PayableRecord {
    const payable = adaptPayableFromBackend(response);
    if (!payable) throw new Error('No se pudo interpretar la cuenta por pagar.');
    return payable;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
