import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { adaptAuthResponseFromBackend, type AuthResponse } from '@domains/session/public-api';
import {
  adaptBusinessFromBackend,
  adaptBusinessListFromBackend,
} from '../../adapters/business/business.adapter';
import type { Business, BusinessStatus, CreateBusinessData } from '../../models/business.model';

/**
 * Contexto de negocio del workspace empresarial (`GET /auth/negocios`,
 * `POST /auth/negocio-activo` y administración en `/empresas/:id/negocios`).
 * Vive en el feature lazy de empresa para no cargar estos flujos en el bundle
 * inicial.
 */
@Injectable({ providedIn: 'root' })
export class BusinessContextService {
  private readonly http = inject(HttpClient);
  private readonly authEndpoint = environment.apiConfig?.endpoints?.auth || '/auth';
  private readonly companiesEndpoint = environment.apiConfig?.endpoints?.companies || '/empresas';
  private readonly apiUrl = `${environment.apiUrl}${this.authEndpoint}`;
  private readonly companiesUrl = `${environment.apiUrl}${this.companiesEndpoint}`;

  private mockBusinesses(): Business[] {
    return [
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
    ];
  }

  list(): Observable<Business[]> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of(this.mockBusinesses()).pipe(delay(150));
    }
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http.get<unknown>(`${this.apiUrl}/negocios`).pipe(
      map(adaptBusinessListFromBackend),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los negocios.'))),
      ),
    );
  }

  /** Lista completa de negocios de la empresa, incluidos suspendidos/archivados. */
  listByCompany(companyId: string): Observable<Business[]> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of(this.mockBusinesses()).pipe(delay(150));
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
        map(adaptBusinessListFromBackend),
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
          const business = adaptBusinessFromBackend(response);
          if (!business) throw new Error('No se pudo interpretar el negocio creado.');
          return business;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear el negocio.'))),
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
        ...this.mockBusinesses()[0],
        id: businessId,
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
          const business = adaptBusinessFromBackend(response);
          if (!business) throw new Error('No se pudo interpretar el negocio actualizado.');
          return business;
        }),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar el negocio.'))),
        ),
      );
  }

  switch(negocioId: string, refreshToken: string): Observable<AuthResponse> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return of({
        user: {
          id: 'mock-user',
          email: 'mock@tienda.com',
          name: 'Mock',
          role: 'empresario',
          tenantId: 'empresa-demo',
          negocioId,
        },
        token: 'mock-jwt-token-xyz-123456789',
        refreshToken,
      }).pipe(delay(150));
    }
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http
      .post<unknown>(`${this.apiUrl}/negocio-activo`, {
        negocio_id: negocioId,
        refresh_token: refreshToken,
      })
      .pipe(
        map((response) => adaptAuthResponseFromBackend(response)),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo cambiar de negocio.'))),
        ),
      );
  }
}
