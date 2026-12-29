import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import { adaptZonaFromBackend, adaptZonasFromBackend } from '../../adapters/zona/zona.adapter';
import { CambioZonaInput, NuevaZonaInput, Zona } from '../../models/zona.model';
import { ZonaRepository } from '../../repositories/zona.repository';

/** Zonas de cobertura logística (`GET/POST/PATCH/DELETE /logistica/zonas`). */
@Injectable({ providedIn: 'root' })
export class ZonaService implements ZonaRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/logistica/zonas';

  list(): Observable<Zona[]> {
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptZonasFromBackend(response)),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar las zonas.'))),
      ),
    );
  }

  create(input: NuevaZonaInput): Observable<Zona> {
    if (!environment.apiUrl) return this.missingApiUrl();
    const payload = {
      nombre: input.nombre.trim(),
      codigo: input.codigo.trim().toLowerCase(),
      color: input.color?.trim() || null,
      negocio_id: input.negocioId ?? null,
    };
    return this.http.post<unknown>(`${environment.apiUrl}${this.endpoint}`, payload).pipe(
      map((response) => this.requireZona(response, 'No se pudo interpretar la zona creada.')),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo crear la zona.'))),
      ),
    );
  }

  update(id: string, input: CambioZonaInput): Observable<Zona> {
    if (!environment.apiUrl) return this.missingApiUrl();
    const payload: { nombre?: string; codigo?: string; color?: string | null; activo?: boolean } =
      {};
    if (input.nombre !== undefined) payload.nombre = input.nombre.trim();
    if (input.codigo !== undefined) payload.codigo = input.codigo.trim().toLowerCase();
    if (input.color !== undefined) payload.color = input.color?.trim() || null;
    if (input.activo !== undefined) payload.activo = input.activo;
    return this.http
      .patch<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((response) =>
          this.requireZona(response, 'No se pudo interpretar la zona actualizada.'),
        ),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar la zona.'))),
        ),
      );
  }

  remove(id: string): Observable<void> {
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http
      .delete<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(id)}`)
      .pipe(
        map(() => undefined),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo eliminar la zona.'))),
        ),
      );
  }

  private requireZona(response: unknown, fallback: string): Zona {
    const zona = adaptZonaFromBackend(unwrapApiSingleResponse(response));
    if (!zona) throw new Error(fallback);
    return zona;
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
