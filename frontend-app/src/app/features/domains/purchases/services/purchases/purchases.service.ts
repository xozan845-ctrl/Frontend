import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptDocumentSettingsFromBackend,
  adaptOrderFromBackend,
  adaptOrdersFromBackend,
  adaptPurchaseFromBackend,
  adaptPurchasesFromBackend,
  adaptSupplierFromBackend,
  adaptSuppliersFromBackend,
  directPurchaseToPayload,
  documentSettingsToPayload,
  newProductPurchaseToPayload,
  orderToPayload,
  purchaseToPayload,
  supplierToPayload,
} from '../../adapters/purchases/purchases-api.adapter';
import type {
  CreateSupplierInput,
  PurchaseDocumentSettings,
  PurchaseOrder,
  PurchaseRecord,
  Supplier,
} from '../../models/purchase.model';
import type { PurchasesRepository } from '../../repositories/purchases.repository';

/** Adaptador HTTP de compras contra `/comercio/*`. */
@Injectable({ providedIn: 'root' })
export class PurchasesService implements PurchasesRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoints = environment.apiConfig.endpoints;
  private readonly base = environment.apiUrl;
  private readonly suppliersEndpoint = `${this.base}${this.endpoints.commerceSuppliers}`;
  private readonly purchasesEndpoint = `${this.base}${this.endpoints.commercePurchases}`;
  private readonly ordersEndpoint = `${this.base}${this.endpoints.commerceOrders}`;
  private readonly settingsEndpoint = `${this.base}${this.endpoints.commerceDocumentSettings}`;

  listSuppliers(): Observable<Supplier[]> {
    return this.http.get<unknown>(this.suppliersEndpoint).pipe(
      map((response) => adaptSuppliersFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los proveedores.')),
    );
  }

  createSupplier(input: CreateSupplierInput): Observable<Supplier> {
    return this.http.post<unknown>(this.suppliersEndpoint, supplierToPayload(input)).pipe(
      map((response) => this.requireSupplier(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar el proveedor.')),
    );
  }

  removeSupplier(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.suppliersEndpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el proveedor.')));
  }

  listPurchases(): Observable<PurchaseRecord[]> {
    return this.http.get<unknown>(this.purchasesEndpoint).pipe(
      map((response) => adaptPurchasesFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las compras.')),
    );
  }

  createPurchase(record: PurchaseRecord): Observable<PurchaseRecord> {
    return this.http.post<unknown>(this.purchasesEndpoint, purchaseToPayload(record)).pipe(
      map((response) => this.requirePurchase(response)),
      catchError((error) => this.fail(error, 'No se pudo registrar la compra.')),
    );
  }

  createDirectPurchase(record: PurchaseRecord): Observable<PurchaseRecord> {
    return this.http
      .post<unknown>(`${this.purchasesEndpoint}/directas`, directPurchaseToPayload(record))
      .pipe(
        map((response) => this.requirePurchase(response)),
        catchError((error) => this.fail(error, 'No se pudo registrar la compra directa.')),
      );
  }

  createNewProductPurchase(record: PurchaseRecord): Observable<PurchaseRecord> {
    return this.http
      .post<unknown>(
        `${this.purchasesEndpoint}/producto-nuevo`,
        newProductPurchaseToPayload(record),
      )
      .pipe(
        map((response) => this.requirePurchase(response)),
        catchError((error) => this.fail(error, 'No se pudo registrar el producto comprado.')),
      );
  }

  cancelPurchase(id: string): Observable<PurchaseRecord> {
    return this.http
      .post<unknown>(`${this.purchasesEndpoint}/${encodeURIComponent(id)}/anular`, {})
      .pipe(
        map((response) => this.requirePurchase(response)),
        catchError((error) => this.fail(error, 'No se pudo anular la compra.')),
      );
  }

  removePurchase(id: string): Observable<void> {
    return this.http
      .delete<void>(`${this.purchasesEndpoint}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar la compra.')));
  }

  listOrders(): Observable<PurchaseOrder[]> {
    return this.http.get<unknown>(this.ordersEndpoint).pipe(
      map((response) => adaptOrdersFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las órdenes.')),
    );
  }

  createOrder(order: PurchaseOrder): Observable<PurchaseOrder> {
    return this.http.post<unknown>(this.ordersEndpoint, orderToPayload(order)).pipe(
      map((response) => this.requireOrder(response)),
      catchError((error) => this.fail(error, 'No se pudo crear la orden.')),
    );
  }

  convertOrder(id: string): Observable<PurchaseOrder> {
    return this.http
      .post<unknown>(`${this.ordersEndpoint}/${encodeURIComponent(id)}/convertir`, {})
      .pipe(
        map((response) => this.requireOrder(response)),
        catchError((error) => this.fail(error, 'No se pudo convertir la orden.')),
      );
  }

  cancelOrder(id: string): Observable<PurchaseOrder> {
    return this.http
      .post<unknown>(`${this.ordersEndpoint}/${encodeURIComponent(id)}/anular`, {})
      .pipe(
        map((response) => this.requireOrder(response)),
        catchError((error) => this.fail(error, 'No se pudo anular la orden.')),
      );
  }

  getDocumentSettings(): Observable<PurchaseDocumentSettings> {
    return this.http.get<unknown>(this.settingsEndpoint).pipe(
      map((response) => adaptDocumentSettingsFromBackend(response)),
      catchError((error) =>
        this.fail(error, 'No se pudieron cargar las preferencias de documentos.'),
      ),
    );
  }

  saveDocumentSettings(settings: PurchaseDocumentSettings): Observable<PurchaseDocumentSettings> {
    return this.http.put<unknown>(this.settingsEndpoint, documentSettingsToPayload(settings)).pipe(
      map((response) => adaptDocumentSettingsFromBackend(response)),
      catchError((error) =>
        this.fail(error, 'No se pudieron guardar las preferencias de documentos.'),
      ),
    );
  }

  private requireSupplier(response: unknown): Supplier {
    const supplier = adaptSupplierFromBackend(response);
    if (!supplier) throw new Error('No se pudo interpretar el proveedor.');
    return supplier;
  }

  private requirePurchase(response: unknown): PurchaseRecord {
    const purchase = adaptPurchaseFromBackend(response);
    if (!purchase) throw new Error('No se pudo interpretar la compra.');
    return purchase;
  }

  private requireOrder(response: unknown): PurchaseOrder {
    const order = adaptOrderFromBackend(response);
    if (!order) throw new Error('No se pudo interpretar la orden.');
    return order;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
