import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import {
  adaptShipmentFromBackend,
  adaptShipmentsFromBackend,
} from '../../adapters/envio/envio.adapter';
import { FiltrosEnvio, Shipment, ShipmentProvider } from '../../models/envio.model';
import { EnvioRepository } from '../../repositories/envio.repository';

/** Guías de despacho de logística (`/admin/envios`, `/empresarios/me/envios`, `/envios`). */
@Injectable({
  providedIn: 'root',
})
export class EnvioService implements EnvioRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoints = environment.apiConfig.endpoints;

  listAdmin(filtros?: FiltrosEnvio): Observable<Shipment[]> {
    return this.list(`${environment.apiUrl}${this.endpoints.adminShipments}`, filtros);
  }

  listCompany(filtros?: FiltrosEnvio): Observable<Shipment[]> {
    return this.list(`${environment.apiUrl}${this.endpoints.companyShipments}`, filtros);
  }

  assignProvider(id: string, provider: ShipmentProvider): Observable<Shipment> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .post<unknown>(
        `${environment.apiUrl}${this.endpoints.companyShipments}/${encodeURIComponent(id)}/asignacion`,
        { proveedor_tipo: provider },
      )
      .pipe(
        map((response) => this.requireShipment(response)),
        catchError((error: unknown) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudo asignar la flota.'))),
        ),
      );
  }

  advanceStatus(id: string, status: string, reason?: string): Observable<Shipment> {
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${this.endpoints.shipments}/${encodeURIComponent(id)}/estado`,
        { estado: status, motivo: reason },
      )
      .pipe(
        map((response) => this.requireShipment(response)),
        catchError((error: unknown) =>
          throwError(
            () => new Error(toUserMessage(error, 'No se pudo actualizar el estado del envío.')),
          ),
        ),
      );
  }

  private list(url: string, filtros?: FiltrosEnvio): Observable<Shipment[]> {
    if (!environment.apiUrl) return this.missingApiUrl();
    let params = new HttpParams();
    if (filtros?.estado) params = params.set('estado', filtros.estado);
    if (filtros?.empresaId) params = params.set('empresa_id', filtros.empresaId);
    if (filtros?.negocioId) params = params.set('negocio_id', filtros.negocioId);
    if (filtros?.cursor) params = params.set('cursor', filtros.cursor);
    if (filtros?.limite) params = params.set('limite', String(filtros.limite));

    return this.http.get<unknown>(url, { params }).pipe(
      map((response) => adaptShipmentsFromBackend(response)),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los envíos.'))),
      ),
    );
  }

  private requireShipment(response: unknown): Shipment {
    // El gateway envuelve las respuestas 2xx en `{ data, meta }` (R-C-1).
    const shipment = adaptShipmentFromBackend(unwrapApiSingleResponse(response));
    if (!shipment) throw new Error('No se pudo interpretar el envío.');
    return shipment;
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
