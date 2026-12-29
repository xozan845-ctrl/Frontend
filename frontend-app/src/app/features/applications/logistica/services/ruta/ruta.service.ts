import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import {
  adaptParadaFromBackend,
  adaptRutaFromBackend,
  adaptRutasFromBackend,
} from '../../adapters/ruta/ruta.adapter';
import {
  AsignacionRuta,
  CambioRuta,
  NuevaParada,
  NuevaRuta,
  Parada,
  Ruta,
} from '../../models/ruta.model';
import { RutaRepository } from '../../repositories/ruta.repository';

/** Rutas y paradas de logística de campo (`/field/rutas`). */
@Injectable({
  providedIn: 'root',
})
export class RutaService implements RutaRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiConfig.endpoints.field}/rutas`;

  list(): Observable<Ruta[]> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptRutasFromBackend(response)),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar las rutas.'))),
      ),
    );
  }

  create(input: NuevaRuta): Observable<Ruta> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(`${environment.apiUrl}${this.endpoint}`, {
        nombre: input.name,
        descripcion: input.description,
      })
      .pipe(
        map((response) => this.requireRoute(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo crear la ruta.'))),
        ),
      );
  }

  addStop(routeId: string, input: NuevaParada): Observable<Parada> {
    if (!environment.apiUrl) return this.missingApiUrl();

    const body: Record<string, unknown> = {
      nombre: input.name,
      ...(input.address ? { direccion: input.address } : {}),
      ...(input.order !== undefined ? { orden: input.order } : {}),
      ...(input.type ? { tipo: input.type } : {}),
      ...(input.envioId?.trim() ? { envioId: input.envioId.trim() } : {}),
      ...(input.podReceptor?.trim() ? { podReceptor: input.podReceptor.trim() } : {}),
      ...(input.podNotas?.trim() ? { podNotas: input.podNotas.trim() } : {}),
    };
    return this.http
      .post<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(routeId)}/paradas`,
        body,
      )
      .pipe(
        map((response) => {
          const stop = adaptParadaFromBackend(unwrapApiSingleResponse(response), routeId);
          if (!stop) throw new Error('No se pudo interpretar la parada.');
          return stop;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo agregar la parada.'))),
        ),
      );
  }

  updateStatus(routeId: string, status: string): Observable<Ruta> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(routeId)}`, {
        estado: status,
      })
      .pipe(
        map((response) => this.requireRoute(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar la ruta.'))),
        ),
      );
  }

  updateRoute(routeId: string, input: CambioRuta): Observable<Ruta> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(routeId)}`, {
        nombre: input.name,
        descripcion: input.description,
      })
      .pipe(
        map((response) => this.requireRoute(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar la ruta.'))),
        ),
      );
  }

  deleteRoute(routeId: string): Observable<void> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .delete<unknown>(`${environment.apiUrl}${this.endpoint}/${encodeURIComponent(routeId)}`)
      .pipe(
        map(() => undefined),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo eliminar la ruta.'))),
        ),
      );
  }

  assignRoute(routeId: string, input: AsignacionRuta): Observable<Ruta> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(routeId)}/asignar`,
        {
          personalIds: input.personalIds,
          ...(input.vehicleId ? { vehiculoId: input.vehicleId } : {}),
        },
      )
      .pipe(
        map((response) => this.requireRoute(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo asignar la ruta.'))),
        ),
      );
  }

  updateStop(
    routeId: string,
    stopId: string,
    updates: { name: string; completed: boolean },
  ): Observable<Parada> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.endpoint}/${encodeURIComponent(routeId)}/paradas/${encodeURIComponent(stopId)}`,
        { nombre: updates.name, completada: updates.completed },
      )
      .pipe(
        map((response) => {
          const stop = adaptParadaFromBackend(unwrapApiSingleResponse(response), routeId);
          if (!stop) throw new Error('No se pudo interpretar la parada.');
          return stop;
        }),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo actualizar la parada.'))),
        ),
      );
  }

  private requireRoute(response: unknown): Ruta {
    // El gateway envuelve las respuestas 2xx en `{ data, meta }` (R-C-1).
    const route = adaptRutaFromBackend(unwrapApiSingleResponse(response));
    if (!route) throw new Error('No se pudo interpretar la ruta.');
    return route;
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
