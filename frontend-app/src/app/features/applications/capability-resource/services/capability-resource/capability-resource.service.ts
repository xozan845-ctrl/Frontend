import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { AuthStore } from '@domains/session/public-api';
import type { ResourceRow } from '../../models/resource-config.model';
import type { CapabilityResourceRepository } from '../../repositories/capability-resource.repository';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Extrae una lista de un envelope `{data}`, `{data:{items}}` o array plano. */
function toRows(raw: unknown): ResourceRow[] {
  const root = asRecord(raw);
  const data = root?.['data'] ?? raw;
  if (Array.isArray(data)) return data.filter((item): item is ResourceRow => !!asRecord(item));
  const record = asRecord(data);
  if (!record) return [];
  const items = record['items'] ?? record['rows'] ?? record['resultados'];
  if (Array.isArray(items)) return items.filter((item): item is ResourceRow => !!asRecord(item));
  return [record];
}

/**
 * Adaptador HTTP genérico de las pantallas por capacidad. La configuración
 * declara el endpoint; este servicio solo resuelve tenant, envelope y errores.
 */
@Injectable({ providedIn: 'root' })
export class CapabilityResourceService implements CapabilityResourceRepository {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthStore);

  list(endpoint: string): Observable<ResourceRow[]> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http.get<unknown>(this.url(endpoint)).pipe(
      map((response) => toRows(response)),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo cargar la información.'))),
      ),
    );
  }

  options(endpoint: string): Observable<ResourceRow[]> {
    return this.list(endpoint);
  }

  create(endpoint: string, payload: Record<string, unknown>): Observable<ResourceRow> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const user = this.auth.user();
    const body: Record<string, unknown> = { ...payload };
    if (user?.tenantId && !body['empresa_id']) body['empresa_id'] = user.tenantId;
    if (user?.negocioId && !body['negocio_id']) body['negocio_id'] = user.negocioId;

    return this.http.post<unknown>(this.url(endpoint), body).pipe(
      map((response) => {
        const rows = toRows(response);
        return rows[0] ?? {};
      }),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo guardar el registro.'))),
      ),
    );
  }

  action(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    path: string,
    payload: Record<string, unknown> = {},
  ): Observable<unknown> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const url = this.url(path);
    const user = this.auth.user();
    const body: Record<string, unknown> = { ...payload };
    if (user?.tenantId && !body['empresa_id']) body['empresa_id'] = user.tenantId;
    if (user?.negocioId && !body['negocio_id']) body['negocio_id'] = user.negocioId;
    const request =
      method === 'DELETE'
        ? this.http.delete<unknown>(url)
        : method === 'PATCH'
          ? this.http.patch<unknown>(url, body)
          : method === 'PUT'
            ? this.http.put<unknown>(url, body)
            : this.http.post<unknown>(url, body);

    return request.pipe(
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo ejecutar la acción.'))),
      ),
    );
  }

  private url(path: string): string {
    const tenantId = this.auth.user()?.tenantId ?? '';
    return `${environment.apiUrl}${path.replace('{empresaId}', encodeURIComponent(tenantId))}`;
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
