import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, catchError, throwError } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import type { BusinessCatalogRepository } from '../../repositories/business-catalog.repository';
import type { CreateCompanyBusiness } from '../../models/business-setup.model';
import {
  adaptPackFromBackend,
  adaptPacksFromBackend,
  adaptVerticalsFromBackend,
} from '../../adapters/business-pack/business-pack.adapter';
import { object, unwrap, uuid } from '../../adapters/validation/validation.adapter';
const fail = (error: unknown) =>
  throwError(
    () => new Error(toUserMessage(error, 'No se pudo consultar la configuración de negocios.')),
  );
@Injectable()
export class BusinessCatalogService implements BusinessCatalogRepository {
  private readonly http = inject(HttpClient);
  private readonly packs = `${environment.apiUrl}${environment.apiConfig.endpoints.packs}`;
  loadVerticals() {
    return this.http
      .get<unknown>(`${this.packs}/verticales`)
      .pipe(map(adaptVerticalsFromBackend), catchError(fail));
  }
  loadPacks(verticalId: string) {
    return this.http
      .get<unknown>(this.packs, { params: { vertical_id: verticalId } })
      .pipe(map(adaptPacksFromBackend), catchError(fail));
  }
  loadPack(code: string, version: number) {
    return this.http
      .get<unknown>(`${this.packs}/${encodeURIComponent(code)}/${version}`)
      .pipe(map(adaptPackFromBackend), catchError(fail));
  }
  createCompany(draft: CreateCompanyBusiness) {
    return this.http
      .post<unknown>(`${environment.apiUrl}${environment.apiConfig.endpoints.companies}`, {
        nombre: draft.name,
        slug: draft.slug,
        vertical_id: draft.verticalId,
        pack_codigo: draft.packCode,
        pack_version: draft.packVersion,
        region_tributaria: draft.regionCode,
      })
      .pipe(
        map((raw) => ({ id: uuid(object(unwrap(raw))['id']) })),
        catchError(fail),
      );
  }
}
