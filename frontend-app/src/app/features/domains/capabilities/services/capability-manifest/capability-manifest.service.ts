import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { defer, Observable, throwError } from 'rxjs';
import { catchError, delay, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import type { CapabilityManifest } from '../../models/capability-manifest.model';
import type { CapabilityManifestRepository } from '../../repositories/capability-manifest.repository';

/** Adaptador HTTP del manifiesto de capacidades (`/empresas/:id/features`). */
@Injectable({ providedIn: 'root' })
export class CapabilityManifestService implements CapabilityManifestRepository {
  private readonly http = inject(HttpClient);
  private readonly businessesEndpoint = `${environment.apiUrl}/empresas`;

  get(companyId: string, businessId?: string): Observable<CapabilityManifest | null> {
    if (environment.apiConfig?.dataSource === 'mock') {
      return defer(() =>
        import('../../adapters/fixtures/capability-manifest.fixture').then((module) => ({
          ...module.MOCK_CAPABILITY_MANIFEST,
          companyId,
          ...(businessId ? { businessId } : {}),
        })),
      ).pipe(delay(150));
    }

    if (!environment.apiUrl) {
      return throwError(
        () =>
          new Error('apiUrl no configurado. Define environment.apiUrl para usar el backend real.'),
      );
    }

    const path = businessId
      ? `${this.businessesEndpoint}/${encodeURIComponent(companyId)}/negocios/${encodeURIComponent(businessId)}/features`
      : `${this.businessesEndpoint}/${encodeURIComponent(companyId)}/features`;

    return this.http.get<unknown>(path).pipe(
      switchMap((response) =>
        import('../../adapters/capability-manifest/capability-manifest.adapter').then((module) =>
          module.adaptCapabilityManifestFromBackend(response),
        ),
      ),
      catchError((error) =>
        throwError(
          () => new Error(toUserMessage(error, 'No se pudo cargar el manifiesto del negocio.')),
        ),
      ),
    );
  }
}
