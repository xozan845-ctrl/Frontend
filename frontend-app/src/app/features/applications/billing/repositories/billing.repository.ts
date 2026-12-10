import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { EmitInvoicePayload, Invoice } from '../models/billing.model';

/** Contrato HTTP de facturación (`/finanzas/comprobantes`). */
export interface BillingRepository {
  listInvoices(): Observable<Invoice[]>;
  emitInvoice(payload: EmitInvoicePayload): Observable<Invoice>;
  downloadPdf(invoiceId: string): Observable<Blob>;
}

/** Token de inyección del repositorio de facturación. */
export const BILLING_REPOSITORY = new InjectionToken<BillingRepository>('BILLING_REPOSITORY');
