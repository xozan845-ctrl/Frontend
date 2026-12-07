import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptLocationFromBackend,
  adaptLocationsFromBackend,
  adaptLocationStockFromBackend,
  adaptLocationStockListFromBackend,
  locationToCreatePayload,
  locationToUpdatePayload,
  transferToPayload,
} from '../../adapters/company-location/company-location.adapter';
import type {
  CompanyLocation,
  CompanyLocationFormValue,
  CompanyLocationStock,
  CompanyTransferFormValue,
} from '../../models/company-location.model';
import type { CompanyLocationRepository } from '../../repositories/company-location.repository';

/** Adaptador HTTP de ubicaciones e inventario por ubicación. */
@Injectable({ providedIn: 'root' })
export class CompanyLocationService implements CompanyLocationRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = environment.apiConfig.endpoints.inventoryLocations;

  list(): Observable<CompanyLocation[]> {
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptLocationsFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar las ubicaciones.')),
    );
  }

  create(form: CompanyLocationFormValue): Observable<CompanyLocation> {
    return this.http
      .post<unknown>(`${environment.apiUrl}${this.endpoint}`, locationToCreatePayload(form))
      .pipe(
        map((response) => this.requireLocation(response)),
        catchError((error) => this.fail(error, 'No se pudo crear la ubicación.')),
      );
  }

  update(id: string, form: CompanyLocationFormValue): Observable<CompanyLocation> {
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}`,
        locationToUpdatePayload(form),
      )
      .pipe(
        map((response) => this.requireLocation(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la ubicación.')),
      );
  }

  stockByLocation(locationId: string): Observable<CompanyLocationStock[]> {
    return this.http
      .get<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(locationId)}/stock`)
      .pipe(
        map((response) => adaptLocationStockListFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar el stock de la ubicación.')),
      );
  }

  stockByItem(itemId: string): Observable<CompanyLocationStock[]> {
    return this.http
      .get<unknown>(
        `${environment.apiUrl}${this.endpoint}/items/${encodeURIComponent(itemId)}/stock`,
      )
      .pipe(
        map((response) => adaptLocationStockListFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar el stock del producto.')),
      );
  }

  setStock(locationId: string, itemId: string, stock: number): Observable<CompanyLocationStock> {
    return this.http
      .put<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(locationId)}/stock/${encodeURIComponent(itemId)}`,
        { stock },
      )
      .pipe(
        map((response) => this.requireStock(response)),
        catchError((error) => this.fail(error, 'No se pudo ajustar el stock.')),
      );
  }

  transfer(form: CompanyTransferFormValue): Observable<void> {
    return this.http
      .post<unknown>(
        `${environment.apiUrl}${this.endpoint}/transferencias`,
        transferToPayload(form),
      )
      .pipe(
        map(() => undefined),
        catchError((error) => this.fail(error, 'No se pudo transferir el stock.')),
      );
  }

  private requireLocation(response: unknown): CompanyLocation {
    const location = adaptLocationFromBackend(response);
    if (!location) throw new Error('No se pudo interpretar la ubicación.');
    return location;
  }

  private requireStock(response: unknown): CompanyLocationStock {
    const stock = adaptLocationStockFromBackend(response);
    if (!stock) throw new Error('No se pudo interpretar el stock.');
    return stock;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
