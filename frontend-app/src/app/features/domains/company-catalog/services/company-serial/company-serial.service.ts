import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptSerializationStateFromBackend,
  adaptSerialUnitFromBackend,
  adaptSerialUnitsFromBackend,
  serialUnitToCreatePayload,
  serialUnitToUpdatePayload,
} from '../../adapters/company-serial/company-serial.adapter';
import type {
  CompanySerialUnit,
  CompanySerialUnitFormValue,
} from '../../models/company-serial.model';
import type { CompanySerialRepository } from '../../repositories/company-serial.repository';

/** Adaptador HTTP de series (`/catalog/items/{id}/series`). */
@Injectable({ providedIn: 'root' })
export class CompanySerialService implements CompanySerialRepository {
  private readonly http = inject(HttpClient);
  private readonly itemsEndpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.products}`;

  list(itemId: string): Observable<CompanySerialUnit[]> {
    return this.http
      .get<unknown>(`${this.itemsEndpoint}/${encodeURIComponent(itemId)}/series`)
      .pipe(
        map((response) => adaptSerialUnitsFromBackend(response)),
        catchError((error) => this.fail(error, 'No se pudieron cargar las unidades serializadas.')),
      );
  }

  create(itemId: string, form: CompanySerialUnitFormValue): Observable<CompanySerialUnit> {
    return this.http
      .post<unknown>(
        `${this.itemsEndpoint}/${encodeURIComponent(itemId)}/series`,
        serialUnitToCreatePayload(form),
      )
      .pipe(
        map((response) => this.requireUnit(response)),
        catchError((error) => this.fail(error, 'No se pudo registrar la unidad serializada.')),
      );
  }

  update(unitId: string, form: CompanySerialUnitFormValue): Observable<CompanySerialUnit> {
    return this.http
      .patch<unknown>(
        `${environment.apiUrl}${environment.apiConfig.endpoints.catalogSeries}/${encodeURIComponent(unitId)}`,
        serialUnitToUpdatePayload(form),
      )
      .pipe(
        map((response) => this.requireUnit(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar la unidad serializada.')),
      );
  }

  setSerialization(itemId: string, active: boolean): Observable<boolean> {
    return this.http
      .patch<unknown>(`${this.itemsEndpoint}/${encodeURIComponent(itemId)}/serializacion`, {
        activo: active,
      })
      .pipe(
        map((response) => adaptSerializationStateFromBackend(response) ?? active),
        catchError((error) => this.fail(error, 'No se pudo cambiar la serialización.')),
      );
  }

  private requireUnit(response: unknown): CompanySerialUnit {
    const unit = adaptSerialUnitFromBackend(response);
    if (!unit) throw new Error('No se pudo interpretar la unidad serializada.');
    return unit;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
