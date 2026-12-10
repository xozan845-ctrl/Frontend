import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptFiscalConfigFromBackend,
  toFiscalConfigPayload,
} from '../../adapters/fiscal-config/fiscal-config.adapter';
import type { FiscalConfig, FiscalConfigInput } from '../../models/fiscal-config.model';
import type { FiscalConfigRepository } from '../../repositories/fiscal-config.repository';

/** Configuración fiscal y de facturación electrónica del tenant. */
@Injectable({ providedIn: 'root' })
export class FiscalConfigService implements FiscalConfigRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.financeFiscalConfig}`;

  get(): Observable<FiscalConfig> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => this.requireConfig(response)),
      catchError((error) => this.fail(error, 'No se pudo cargar la configuración fiscal.')),
    );
  }

  save(input: FiscalConfigInput): Observable<FiscalConfig> {
    return this.http.put<unknown>(this.endpoint, toFiscalConfigPayload(input)).pipe(
      map((response) => this.requireConfig(response)),
      catchError((error) => this.fail(error, 'No se pudo guardar la configuración fiscal.')),
    );
  }

  private requireConfig(response: unknown): FiscalConfig {
    const config = adaptFiscalConfigFromBackend(response);
    if (!config) throw new Error('No se pudo interpretar la configuración fiscal.');
    return config;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
