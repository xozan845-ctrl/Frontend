import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import { unwrapApiSingleResponse } from '@core/models/api-response.dto';
import {
  STORAGE_REPOSITORY,
  storagePublicObjectUrl,
  type StorageRepository,
} from '../../../file-storage/public-api';
import type { CatalogProductImage } from '../../../catalog/public-api';
import type { CompanyImageRepository } from '../../repositories/company-image.repository';

/** Adaptador HTTP de imágenes de producto (storage + item-service). */
@Injectable({ providedIn: 'root' })
export class CompanyImageService implements CompanyImageRepository {
  private readonly http = inject(HttpClient);
  private readonly storage = inject<StorageRepository>(STORAGE_REPOSITORY);
  private readonly itemsEndpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.products}`;

  upload(itemId: string, file: File, order: number): Observable<CatalogProductImage> {
    return this.storage
      .requestUpload({
        name: file.name,
        contentType: file.type || 'image/png',
        sizeBytes: file.size,
        folder: 'productos',
        isPublic: true,
      })
      .pipe(
        switchMap((upload) =>
          this.storage
            .uploadToUrl(upload.uploadUrl, upload.headers, file)
            .pipe(map(() => upload.objectId)),
        ),
        switchMap((objectId) => this.storage.confirm(objectId).pipe(map(() => objectId))),
        switchMap((objectId) =>
          this.http
            .post<unknown>(`${this.itemsEndpoint}/${encodeURIComponent(itemId)}/imagenes`, {
              objeto_id: objectId,
              orden: order,
              es_principal: order === 0,
            })
            .pipe(map((response) => this.requireImage(response, objectId))),
        ),
        catchError((error) => this.fail(error, 'No se pudo subir la imagen.')),
      );
  }

  remove(itemId: string, imageId: string): Observable<void> {
    return this.http
      .delete<void>(
        `${this.itemsEndpoint}/${encodeURIComponent(itemId)}/imagenes/${encodeURIComponent(imageId)}`,
      )
      .pipe(catchError((error) => this.fail(error, 'No se pudo eliminar la imagen.')));
  }

  private requireImage(response: unknown, objectId: string): CatalogProductImage {
    const dto = unwrapApiSingleResponse<Record<string, unknown>>(response);
    if (!dto || typeof dto !== 'object') {
      throw new Error('No se pudo interpretar la imagen.');
    }
    const id = String(dto['id'] ?? '');
    if (!id) throw new Error('No se pudo interpretar la imagen.');
    return {
      id,
      objectId,
      order: Number(dto['orden'] ?? 0),
      isMain: dto['es_principal'] === true,
      url: storagePublicObjectUrl(objectId),
    };
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
