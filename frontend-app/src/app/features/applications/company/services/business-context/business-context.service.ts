import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { adaptAuthResponseFromBackend, type AuthResponse } from '@domains/session/public-api';
import { adaptBusinessListFromBackend } from '../../adapters/business/business.adapter';
import type { Business } from '../../models/business.model';

/**
 * Contexto de negocio del selector del shell (`GET /auth/negocios` y
 * `POST /auth/negocio-activo`). La administración completa vive en
 * `CompanyBusinessesService`, cargado con la página lazy de negocios.
 */
@Injectable({ providedIn: 'root' })
export class BusinessContextService {
  private readonly http = inject(HttpClient);
  private readonly authEndpoint = environment.apiConfig?.endpoints?.auth || '/auth';
  private readonly apiUrl = `${environment.apiUrl}${this.authEndpoint}`;

  private mockBusinesses(): Business[] {
    return [
      {
        id: 'negocio-demo',
        code: 'principal',
        name: 'Negocio demo',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
        isDefault: true,
      },
      {
        id: 'negocio-norte',
        code: 'norte',
        name: 'Negocio Norte',
        verticalId: 'retail',
        packCode: 'pack_retail_ecommerce',
        packVersion: 1,
        isDefault: false,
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
