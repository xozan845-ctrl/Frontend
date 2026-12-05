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
  adaptScaleFromBackend,
  adaptScalesFromBackend,
  adaptTariffFromBackend,
  adaptTariffsFromBackend,
  priceItemToCreatePayload,
  priceItemToUpdatePayload,
  priceListToCreatePayload,
  priceListToUpdatePayload,
  scaleToPayload,
  tariffToPayload,
} from '../../adapters/company-pricing/company-pricing.adapter';
import type {
  CompanyPriceItem,
  CompanyPriceItemFormValue,
  CompanyPriceList,
  CompanyPriceListFormValue,
  CompanyScale,
  CompanyScaleFormValue,
  CompanyTariff,
  CompanyTariffFormValue,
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

  listTariffs(itemId: string): Observable<CompanyTariff[]> {
    return this.http.get<unknown>(`${this.itemEndpoint(itemId)}/tarifas`).pipe(
      map((response) => adaptTariffsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las tarifas.')),
    );
  }

  createTariff(itemId: string, form: CompanyTariffFormValue): Observable<CompanyTariff> {
    return this.http
      .post<unknown>(`${this.itemEndpoint(itemId)}/tarifas`, tariffToPayload(form))
      .pipe(
        map((response) => this.requireTariff(response)),
        catchError((error) => this.fail(error, 'No se pudo crear la tarifa.')),
      );
  }

  updateTariff(
    itemId: string,
    tariffId: string,
    form: CompanyTariffFormValue,
  ): Observable<CompanyTariff> {
    return this.http
      .patch<unknown>(
        `${this.itemEndpoint(itemId)}/tarifas/${encodeURIComponent(tariffId)}`,
        tariffToPayload(form),
      )
      .pipe(
        map((response) => this.requireTariff(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la tarifa.')),
      );
  }

  deleteTariff(itemId: string, tariffId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.itemEndpoint(itemId)}/tarifas/${encodeURIComponent(tariffId)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar la tarifa.')));
  }

  listScales(itemId: string): Observable<CompanyScale[]> {
    return this.http.get<unknown>(`${this.itemEndpoint(itemId)}/escalas`).pipe(
      map((response) => adaptScalesFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las escalas.')),
    );
  }

  createScale(itemId: string, form: CompanyScaleFormValue): Observable<CompanyScale> {
    return this.http
      .post<unknown>(`${this.itemEndpoint(itemId)}/escalas`, scaleToPayload(form))
      .pipe(
        map((response) => this.requireScale(response)),
        catchError((error) => this.fail(error, 'No se pudo crear la escala.')),
      );
  }

  updateScale(
    itemId: string,
    scaleId: string,
    form: CompanyScaleFormValue,
  ): Observable<CompanyScale> {
    return this.http
      .patch<unknown>(
        `${this.itemEndpoint(itemId)}/escalas/${encodeURIComponent(scaleId)}`,
        scaleToPayload(form),
      )
      .pipe(
        map((response) => this.requireScale(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la escala.')),
      );
  }

  deleteScale(itemId: string, scaleId: string): Observable<void> {
    return this.http
      .delete<void>(`${this.itemEndpoint(itemId)}/escalas/${encodeURIComponent(scaleId)}`)
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar la escala.')));
  }

  private itemEndpoint(itemId: string): string {
    return `${environment.apiUrl}${environment.apiConfig.endpoints.products}/${encodeURIComponent(itemId)}`;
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

  private requireTariff(response: unknown): CompanyTariff {
    const tariff = adaptTariffFromBackend(response);
    if (!tariff) throw new Error('No se pudo interpretar la tarifa.');
    return tariff;
  }

  private requireScale(response: unknown): CompanyScale {
    const scale = adaptScaleFromBackend(response);
    if (!scale) throw new Error('No se pudo interpretar la escala.');
    return scale;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
