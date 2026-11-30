import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, catchError, throwError } from 'rxjs';
import { toUserMessage } from '@core/models/api-error';
import { environment } from '../../../../../../environments/environment';
import { adaptAuthResponseFromBackend } from '@domains/session/public-api';
import type { BusinessRepository } from '../../repositories/business.repository';
import type { CreateBusiness } from '../../models/business.model';
import {
  adaptBusinessFromBackend,
  adaptBusinessesFromBackend,
} from '../../adapters/business/business.adapter';
import { adaptBusinessManifestFromBackend } from '../../adapters/business-manifest/business-manifest.adapter';
import { unwrap, uuid } from '../../adapters/validation/validation.adapter';

const fail = (error: unknown) =>
  throwError(() => new Error(toUserMessage(error, 'No se pudo resolver el contexto de negocio.')));

@Injectable()
export class BusinessContextService implements BusinessRepository {
  private readonly http = inject(HttpClient);
  private readonly authUrl = `${environment.apiUrl}${environment.apiConfig.endpoints.auth}`;
  private readonly companyUrl = `${environment.apiUrl}${environment.apiConfig.endpoints.companies}`;

  loadAvailableBusinesses() {
    return this.http
      .get<unknown>(`${this.authUrl}/negocios`)
      .pipe(map(adaptBusinessesFromBackend), catchError(fail));
  }

  loadCompanyBusinesses(companyId: string) {
    return this.http
      .get<unknown>(`${this.companyUrl}/${uuid(companyId)}/negocios`)
      .pipe(map(adaptBusinessesFromBackend), catchError(fail));
  }

  loadManifest(companyId: string, businessId: string) {
    return this.http
      .get<unknown>(`${this.companyUrl}/${uuid(companyId)}/negocios/${uuid(businessId)}/features`)
      .pipe(map(adaptBusinessManifestFromBackend), catchError(fail));
  }

  selectBusiness(refreshToken: string, businessId: string) {
    return this.http
      .post<unknown>(`${this.authUrl}/negocio-activo`, {
        refresh_token: refreshToken,
        negocio_id: uuid(businessId),
      })
      .pipe(
        map((response) => adaptAuthResponseFromBackend(response)),
        catchError(fail),
      );
  }

  createBusiness(companyId: string, draft: CreateBusiness) {
    return this.http
      .post<unknown>(`${this.companyUrl}/${uuid(companyId)}/negocios`, {
        codigo: draft.code,
        nombre: draft.name,
        vertical_id: draft.verticalId,
        pack_codigo: draft.packCode,
        pack_version: draft.packVersion,
      })
      .pipe(
        map((response) => adaptBusinessFromBackend(unwrap(response))),
        catchError(fail),
      );
  }
}
