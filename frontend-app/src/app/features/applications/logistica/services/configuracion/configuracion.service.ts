import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import { adaptConfiguracionFromBackend } from '../../adapters/configuracion/configuracion.adapter';
import { CambioConfiguracionInput, ConfiguracionLogistica } from '../../models/configuracion.model';
import { ConfiguracionRepository } from '../../repositories/configuracion.repository';

/** Configuración logística (`GET/PATCH /logistica/configuracion`). */
@Injectable({ providedIn: 'root' })
export class ConfiguracionService implements ConfiguracionRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/logistica/configuracion';

  obtener(): Observable<ConfiguracionLogistica> {
    if (!environment.apiUrl) return this.missingApiUrl();
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) =>
        this.requireConfiguracion(response, 'No se pudo interpretar la configuración.'),
      ),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo cargar la configuración.'))),
      ),
    );
  }

  actualizar(cambio: CambioConfiguracionInput): Observable<ConfiguracionLogistica> {
    if (!environment.apiUrl) return this.missingApiUrl();
    const payload = {
      nombre_operacion: cambio.nombreOperacion.trim(),
      telefono_contacto: cambio.telefonoContacto.trim() || null,
      correo_contacto: cambio.correoContacto.trim() || null,
      hora_corte: cambio.horaCorte.trim() || null,
      permitir_contraentrega: cambio.permitirContraentrega,
      notificar_incidencias: cambio.notificarIncidencias,
    };
    return this.http.patch<unknown>(`${environment.apiUrl}${this.endpoint}`, payload).pipe(
      map((response) =>
        this.requireConfiguracion(response, 'No se pudo interpretar la configuración guardada.'),
      ),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo guardar la configuración.'))),
      ),
    );
  }

  private requireConfiguracion(response: unknown, fallback: string): ConfiguracionLogistica {
    const configuracion = adaptConfiguracionFromBackend(unwrapApiSingleResponse(response));
    if (!configuracion) throw new Error(fallback);
    return configuracion;
  }

  private missingApiUrl<T>(): Observable<T> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
