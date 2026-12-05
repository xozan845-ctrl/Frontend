import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptPriceItemFromBackend,
  adaptPriceItemsFromBackend,
  adaptPriceListFromBackend,
  adaptPriceListsFromBackend,
  priceItemToCreatePayload,
  priceItemToUpdatePayload,
  priceListToCreatePayload,
  priceListToUpdatePayload,
} from '../../adapters/company-pricing/company-pricing.adapter';
import type {
  CompanyPriceItem,
  CompanyPriceItemFormValue,
  CompanyPriceList,
  CompanyPriceListFormValue,
} from '../../models/company-pricing.model';
import type { CompanyPricingRepository } from '../../repositories/company-pricing.repository';

/** Adaptador HTTP de listas de precio (`/catalog/listas-precio`). */
@Injectable({ providedIn: 'root' })
export class CompanyPricingService implements CompanyPricingRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = environment.apiConfig.endpoints.catalogPriceLists;

  listPriceLists(): Observable<CompanyPriceList[]> {
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptPriceListsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las listas de precio.')),
    );
  }

  createPriceList(form: CompanyPriceListFormValue): Observable<CompanyPriceList> {
    return this.http
      .post<unknown>(`${environment.apiUrl}${this.endpoint}`, priceListToCreatePayload(form))
      .pipe(
        map((response) => this.requireList(response)),
        catchError((error) => this.fail(error, 'No se pudo crear la lista de precio.')),
      );
  }

  updatePriceList(id: string, form: CompanyPriceListFormValue): Observable<CompanyPriceList> {
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}`,
        priceListToUpdatePayload(form),
      )
      .pipe(
        map((response) => this.requireList(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la lista de precio.')),
      );
  }

  listPrices(listId: string): Observable<CompanyPriceItem[]> {
    return this.http
      .get<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(listId)}/precios`)
      .pipe(
        map((response) => adaptPriceItemsFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudieron cargar los precios de la lista.')),
      );
  }

  createPrice(listId: string, form: CompanyPriceItemFormValue): Observable<CompanyPriceItem> {
    return this.http
      .post<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(listId)}/precios`,
        priceItemToCreatePayload(form),
      )
      .pipe(
        map((response) => this.requirePrice(response)),
        catchError((error) => this.fail(error, 'No se pudo agregar el precio.')),
      );
  }

  updatePrice(
    listId: string,
    priceId: string,
    form: CompanyPriceItemFormValue,
  ): Observable<CompanyPriceItem> {
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(listId)}/precios/${encodeURIComponent(priceId)}`,
        priceItemToUpdatePayload(form),
      )
      .pipe(
        map((response) => this.requirePrice(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el precio.')),
      );
  }

  deletePrice(listId: string, priceId: string): Observable<void> {
    return this.http
      .delete<void>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(listId)}/precios/${encodeURIComponent(priceId)}`,
      )
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar el precio.')));
  }

  private requireList(response: unknown): CompanyPriceList {
    const list = adaptPriceListFromBackend(response);
    if (!list) throw new Error('No se pudo interpretar la lista de precio.');
    return list;
  }

  private requirePrice(response: unknown): CompanyPriceItem {
    const price = adaptPriceItemFromBackend(response);
    if (!price) throw new Error('No se pudo interpretar el precio.');
    return price;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
