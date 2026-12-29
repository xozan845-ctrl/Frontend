import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import { adaptResumenLogisticaFromBackend } from '../../adapters/reporte/reporte.adapter';
import { ResumenLogistica } from '../../models/reporte.model';
import { ReporteRepository } from '../../repositories/reporte.repository';

/** Reportes de logística (`GET /logistica/reportes`). */
@Injectable({ providedIn: 'root' })
export class ReporteService implements ReporteRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/logistica/reportes';

  resumen(): Observable<ResumenLogistica> {
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => {
        const resumen = adaptResumenLogisticaFromBackend(unwrapApiSingleResponse(response));
        if (!resumen) throw new Error('No se pudo interpretar el resumen de logística.');
        return resumen;
      }),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo cargar el reporte.'))),
      ),
    );
  }
}
