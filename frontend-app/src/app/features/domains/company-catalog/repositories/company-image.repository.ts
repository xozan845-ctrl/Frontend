import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';
import type { CatalogProductImage } from '../../catalog/public-api';

/** Contrato HTTP de imágenes de producto. */
export interface CompanyImageRepository {
  upload(itemId: string, file: File, order: number): Observable<CatalogProductImage>;
  remove(itemId: string, imageId: string): Observable<void>;
}

/** Token de inyección del repositorio de imágenes. */
export const COMPANY_IMAGE_REPOSITORY = new InjectionToken<CompanyImageRepository>(
  'COMPANY_IMAGE_REPOSITORY',
);
