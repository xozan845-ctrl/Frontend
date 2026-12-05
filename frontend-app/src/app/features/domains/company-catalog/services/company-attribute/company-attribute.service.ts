import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../../environments/environment';
import { toUserMessage } from '@core/models/api-error';
import {
  adaptAttributeSchemasFromBackend,
  attributeSchemaToPayload,
} from '../../adapters/company-attribute/company-attribute.adapter';
import type {
  CompanyAttributeSchema,
  CompanyAttributeSchemaFormValue,
  CompanyAttributeValues,
} from '../../models/company-attribute.model';
import {
  CATALOG_PRODUCT_REPOSITORY,
  type CatalogProductRepository,
} from '../../../catalog/public-api';
import type { CompanyAttributeRepository } from '../../repositories/company-attribute.repository';

/** Adaptador HTTP de esquemas de atributos (`/catalog/items/atributos/esquemas`). */
@Injectable({ providedIn: 'root' })
export class CompanyAttributeService implements CompanyAttributeRepository {
  private readonly http = inject(HttpClient);
  private readonly products = inject<CatalogProductRepository>(CATALOG_PRODUCT_REPOSITORY);
  private readonly endpoint = `${environment.apiUrl}${environment.apiConfig.endpoints.products}/atributos/esquemas`;

  listSchemas(): Observable<CompanyAttributeSchema[]> {
    return this.http.get<unknown>(this.endpoint).pipe(
      map((response) => adaptAttributeSchemasFromBackend(response)),
      catchError((error) => this.fail(error, 'No se pudieron cargar los esquemas de atributos.')),
    );
  }

  saveSchema(form: CompanyAttributeSchemaFormValue): Observable<CompanyAttributeSchema> {
    return this.http.post<unknown>(this.endpoint, attributeSchemaToPayload(form)).pipe(
      map(() => ({
        id: `${form.type}:${form.category.trim().toLowerCase()}`,
        companyId: '',
        type: form.type,
        category: form.category.trim(),
        fields: form.fields,
        version: 1,
        active: true,
      })),
      catchError((error) => this.fail(error, 'No se pudo guardar el esquema de atributos.')),
    );
  }

  saveProductAttributes(productId: string, values: CompanyAttributeValues): Observable<void> {
    return this.products.update(productId, { attributes: values }).pipe(
      map(() => undefined),
      catchError((error) => this.fail(error, 'No se pudieron guardar los atributos del producto.')),
    );
  }

  private fail(error: unknown, fallback: string): Observable<never> {
    return throwError(() => new Error(toUserMessage(error, fallback)));
  }
}
