import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { adaptClientesFromBackend } from '../../adapters/cliente/cliente.adapter';
import { ClienteLogistico } from '../../models/cliente.model';
import { ClienteRepository } from '../../repositories/cliente.repository';

/** Clientes de logística de campo (`GET /field/clientes`). */
@Injectable({ providedIn: 'root' })
export class ClienteService implements ClienteRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiConfig.endpoints.field}/clientes`;

  list(): Observable<ClienteLogistico[]> {
    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }
    return this.http.get<unknown>(`${environment.apiUrl}${this.endpoint}`).pipe(
      map((response) => adaptClientesFromBackend(response)),
      catchError((error: unknown) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los clientes.'))),
      ),
    );
  }
}
