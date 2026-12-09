import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptSupplierFromBackend,
  adaptSuppliersFromBackend,
  supplierToPayload,
} from '../../adapters/purchases/purchases-api.adapter';
import type { CreateSupplierInput, Supplier } from '../../models/purchase.model';
import type { PurchasesRepository } from '../../repositories/purchases.repository';

/** Adaptador HTTP de proveedores (`/comercio/proveedores`). */
@Injectable({ providedIn: 'root' })
export class PurchasesService implements PurchasesRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/comercio/proveedores`;

  listSuppliers(): Observable<Supplier[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptSuppliersFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los proveedores.')),
    );
  }

  createSupplier(input: CreateSupplierInput): Observable<Supplier> {
    return this.http.post<unknown>(this.endpoint, supplierToPayload(input)).pipe(
      map((response) => this.requireSupplier(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar el proveedor.')),
    );
  }

  removeSupplier(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.endpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el proveedor.')));
  }

  private requireSupplier(response: unknown): Supplier {
    const supplier = adaptSupplierFromBackend(response);
    if (!supplier) throw new Error('No se pudo interpretar el proveedor.');
    return supplier;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
