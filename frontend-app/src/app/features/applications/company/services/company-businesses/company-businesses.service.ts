import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { isSubscriptionRequiredError, toUserMessage } from '@core/models/api-error';
import {
  adaptBusinessAdminFromBackend,
  adaptBusinessAdminListFromBackend,
} from '../../adapters/business/business-admin.adapter';
import type { Business, BusinessStatus, CreateBusinessData } from '../../models/business.model';

/**
 * Administración de negocios (`/empresas/:id/negocios`). Se provee en la ruta
 * lazy de negocios para no cargar el alta/estados en el bundle inicial.
 */
@Injectable()
export class CompanyBusinessesService {
  private readonly http = inject(HttpClient);
  private readonly companiesEndpoint = environment.apiConfig?.endpoints?.companies || '/empresas';
  private readonly companiesUrl = `${environment.apiUrl}${this.companiesEndpoint}`;

  /** Lista completa de negocios de la empresa, incluidos suspendidos/archivados. */
  listByCompany(companyId: string): Observable<Business[]> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of([
        {
          id: 'negocio-demo',
          code: 'principal',
          name: 'Negocio demo',
          verticalId: 'retail',
          verticalName: 'Retail',
          packCode: 'pack_retail_ecommerce',
          packVersion: 1,
          packName: 'Retail Ecommerce',
          isDefault: true,
          status: 'activo',
        },
      ]).pipe(delay(150));
    }
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http
      .get<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/negocios`)
      .pipe(
        map(adaptBusinessAdminListFromBackend),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los negocios.'))),
        ),
      );
  }

  create(companyId: string, data: CreateBusinessData): Observable<Business> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of({
        id: `negocio-${data.code}`,
        code: data.code,
        name: data.name,
        verticalId: data.verticalId,
        packCode: data.packCode,
        packVersion: data.packVersion,
        isDefault: false,
        status: 'activo',
      }).pipe(delay(150));
    }
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http
      .post<unknown>(`${this.companiesUrl}/${encodeURIComponent(companyId)}/negocios`, {
        codigo: data.code,
        nombre: data.name,
        vertical_id: data.verticalId,
        pack_codigo: data.packCode,
        pack_version: data.packVersion,
      })
      .pipe(
        map((response) => {
          const business = adaptBusinessAdminFromBackend(response);
          if (!business) throw new Error('No se pudo interpretar el negocio creado.');
          return business;
        }),
        catchError((error) => {
          const failure = new Error(
            toUserMessage(error, 'No se pudo crear el negocio.'),
          ) as Error & { requiresPlan?: boolean };
          if (isSubscriptionRequiredError(error)) failure.requiresPlan = true;
          return throwError(() => failure);
        }),
      );
  }

  rename(companyId: string, businessId: string, name: string): Observable<Business> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of({
        id: businessId,
        code: businessId,
        name: name.trim(),
        verticalId: 'retail',
        isDefault: false,
        status: 'activo',
      }).pipe(delay(150));
    }
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/negocios/${encodeURIComponent(businessId)}`,
        { nombre: name.trim() },
      )
      .pipe(
        map((response) => {
          const business = adaptBusinessAdminFromBackend(response);
          if (!business) throw new Error('No se pudo interpretar el negocio actualizado.');
          return business;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo renombrar el negocio.'))),
        ),
      );
  }

  changeStatus(
    companyId: string,
    businessId: string,
    status: BusinessStatus,
  ): Observable<Business> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of({
        id: businessId,
        code: businessId,
        name: businessId,
        verticalId: 'retail',
        isDefault: false,
        status,
      }).pipe(delay(150));
    }
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http
      .patch<unknown>(
        `${this.companiesUrl}/${encodeURIComponent(companyId)}/negocios/${encodeURIComponent(businessId)}/estado`,
        { estado: status },
      )
      .pipe(
        map((response) => {
          const business = adaptBusinessAdminFromBackend(response);
          if (!business) throw new Error('No se pudo interpretar el negocio actualizado.');
          return business;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar el negocio.'))),
        ),
      );
  }
}
