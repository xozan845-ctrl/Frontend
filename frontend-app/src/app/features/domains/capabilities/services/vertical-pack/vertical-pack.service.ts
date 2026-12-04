import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { defer, Observable, throwError } from 'rxjs';
import { catchError, delay, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import type { Pack, TaxRegion, Vertical } from '../../models/vertical-pack.model';
import type { VerticalPackRepository } from '../../repositories/vertical-pack.repository';

/** Adaptador HTTP del catálogo de verticales, packs y regiones tributarias. */
@Injectable({ providedIn: 'root' })
export class VerticalPackService implements VerticalPackRepository {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/packs`;

  listVerticals(): Observable<Vertical[]> {
    if (this.isMock()) {
      return defer(() =>
        import('../../adapters/fixtures/capability-manifest.fixture').then(
          (module) => module.MOCK_VERTICALS,
        ),
      ).pipe(delay(120));
    }
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http.get<unknown>(`${this.endpoint}/verticales`).pipe(
      switchMap((response) =>
        import('../../adapters/vertical-pack/vertical-pack.adapter').then((module) =>
          module.adaptVerticalListFromBackend(response),
        ),
      ),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar las verticales.'))),
      ),
    );
  }

  listPacks(verticalCode?: string): Observable<Pack[]> {
    if (this.isMock()) {
      return defer(() =>
        import('../../adapters/fixtures/capability-manifest.fixture').then((module) =>
          verticalCode
            ? module.MOCK_PACKS.filter((pack) => pack.verticalCode === verticalCode)
            : module.MOCK_PACKS,
        ),
      ).pipe(delay(120));
    }
    if (!environment.apiUrl) return this.missingApiUrl();

    const query = verticalCode ? `?vertical_id=${encodeURIComponent(verticalCode)}` : '';
    return this.http.get<unknown>(`${this.endpoint}${query}`).pipe(
      switchMap((response) =>
        import('../../adapters/vertical-pack/vertical-pack.adapter').then((module) =>
          module.adaptPackListFromBackend(response),
        ),
      ),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar los packs.'))),
      ),
    );
  }

  getPack(code: string, version: number): Observable<Pack | null> {
    if (this.isMock()) {
      return defer(() =>
        import('../../adapters/fixtures/capability-manifest.fixture').then(
          (module) =>
            module.MOCK_PACKS.find((pack) => pack.code === code && pack.version === version) ??
            null,
        ),
      ).pipe(delay(120));
    }
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http.get<unknown>(`${this.endpoint}/${encodeURIComponent(code)}/${version}`).pipe(
      switchMap((response) =>
        import('../../adapters/vertical-pack/vertical-pack.adapter').then((module) =>
          module.adaptPackFromBackend(response),
        ),
      ),
      catchError((error) =>
        throwError(() => new Error(toUserMessage(error, 'No se pudo cargar el pack.'))),
      ),
    );
  }

  listPackRegions(code: string, version: number): Observable<TaxRegion[]> {
    if (this.isMock()) {
      return defer(() =>
        import('../../adapters/fixtures/capability-manifest.fixture').then(
          (module) => module.MOCK_REGIONS,
        ),
      ).pipe(delay(120));
    }
    if (!environment.apiUrl) return this.missingApiUrl();

    return this.http
      .get<unknown>(`${this.endpoint}/${encodeURIComponent(code)}/${version}/regiones`)
      .pipe(
        switchMap((response) =>
          import('../../adapters/vertical-pack/vertical-pack.adapter').then((module) =>
            module.adaptTaxRegionListFromBackend(response),
          ),
        ),
        catchError((error) =>
          throwError(() => new Error(toUserMessage(error, 'No se pudieron cargar las regiones.'))),
        ),
      );
  }

  private isMock(): boolean {
    return environment.apiConfig?.dataSource === 'mock';
  }

  private missingApiUrl(): Observable<never> {
    return throwError(
      () =>
        new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
    );
  }
}
