import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { adaptVendorStoreProfileFromBackend } from '../../adapters/vendor/vendor-store-profile.adapter';
import type {
  StoreContentInput,
  VendorStoreProfile,
} from '../../models/vendor-store-profile.model';
import type { VendorStoreProfileRepository } from '../../repositories/vendor-store-profile.repository';

@Injectable({ providedIn: 'root' })
export class VendorStoreProfileService implements VendorStoreProfileRepository {
  private readonly http = inject(HttpClient);

  getProfile(): Observable<VendorStoreProfile> {
    return this.http
      .get<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.vendor}/me/tienda`)
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo cargar la tienda.')),
      );
  }

  updateSlug(storeId: string, slug: string): Observable<VendorStoreProfile> {
    return this.http
      .patch<unknown>(`${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}/slug`, { slug })
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el slug.')),
      );
  }

  updateContent(storeId: string, content: StoreContentInput): Observable<VendorStoreProfile> {
    return this.http
      .patch<unknown>(`${environment.apiUrl}/tiendas/${encodeURIComponent(storeId)}/contenido`, {
        sobre_nosotros: content.about,
        anuncio_texto: content.announcement,
        anuncio_enlace: content.announcementLink,
        anuncio_activo: content.announcementActive,
      })
      .pipe(
        map((response) => this.requireProfile(response)),
        catchError((error) => this.fail(error, 'No se pudo actualizar el contenido.')),
      );
  }

  private requireProfile(response: unknown): VendorStoreProfile {
    const profile = adaptVendorStoreProfileFromBackend(response);
    if (!profile) throw new Error('No se pudo interpretar la tienda.');
    return profile;
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
