import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptInvoiceFromBackend,
  adaptInvoicesFromBackend,
  emitInvoiceToPayload,
} from '../../adapters/billing/billing-api.adapter';
import type { EmitInvoicePayload, Invoice } from '../../models/billing.model';
import type { BillingRepository } from '../../repositories/billing.repository';

/** Adaptador HTTP de facturación contra `/finanzas/comprobantes`. */
@Injectable({ providedIn: 'root' })
export class BillingService implements BillingRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.financeInvoices}`;

  listInvoices(): Observable<Invoice[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptInvoicesFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las facturas.')),
    );
  }

  emitInvoice(payload: EmitInvoicePayload): Observable<Invoice> {
    return this.http.post<unknown>(this.endpoint, emitInvoiceToPayload(payload)).pipe(
      map((response) => this.requireInvoice(response)),
      catchError((error) => this.fail(error, 'No se pudo emitir la factura.')),
    );
  }

  downloadPdf(invoiceId: string): Observable<Blob> {
    return this.http
      .get(`${this.endpoint}/${encodeURIComponent(invoiceId)}/pdf`, {
        responseType: 'blob',
      })
      .pipe(
        catchError((error) => this.fail(error, 'No se pudo descargar el PDF del comprobante.')),
      );
  }

  private requireInvoice(response: unknown): Invoice {
    const invoice = adaptInvoiceFromBackend(response);
    if (!invoice) throw new Error('No se pudo interpretar la factura.');
    return invoice;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
