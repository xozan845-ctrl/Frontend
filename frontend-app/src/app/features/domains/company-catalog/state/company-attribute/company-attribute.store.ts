import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import type { CatalogProduct } from '../../../catalog/public-api';
import {
  validateCompanyAttributeSchema,
  type CompanyAttributeSchemaFormValue,
  type CompanyAttributeValues,
} from '../../models/company-attribute.model';
import { COMPANY_ATTRIBUTE_REPOSITORY } from '../../repositories/company-attribute.repository';
import type { CompanyAttributeState } from './company-attribute.state';

const initialState: CompanyAttributeState = {
  schemas: [],
  loading: false,
  error: null,
  savingSchema: false,
  lastSchemaSaved: null,
  selectedProductId: null,
  selectedSchema: null,
  values: {},
  savingValues: false,
  valuesError: null,
  valuesSaved: false,
};

/**
 * Esquemas de atributos por categoría y valores del producto seleccionado.
 * El backend sigue siendo la autoridad del JSON Schema.
 */
export const CompanyAttributeStore = signalStore(
  withState(initialState),
  withComputed(({ schemas, values, selectedSchema }) => ({
    schemaCount: computed(() => schemas().length),
    hasSchemas: computed(() => schemas().length > 0),
    fieldCount: computed(() => selectedSchema()?.fields.length ?? 0),
    hasValues: computed(() => Object.keys(values()).length > 0),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_ATTRIBUTE_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const failSchemas = (message: string) => {
        patchState(store, { loading: false, savingSchema: false, error: message });
        notificationService.showError(message);
      };

      const failValues = (message: string) => {
        patchState(store, { savingValues: false, valuesError: message });
        notificationService.showError(message);
      };

      return {
        loadSchemas: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap(() =>
              repo.listSchemas().pipe(
                tap((schemas) => patchState(store, { schemas, loading: false, error: null })),
                catchError((error: Error) => {
                  failSchemas(error.message || 'No se pudieron cargar los esquemas.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        saveSchema: rxMethod<CompanyAttributeSchemaFormValue>(
          pipe(
            tap(() => patchState(store, { savingSchema: true, error: null })),
            switchMap((form) => {
              const validationError = validateCompanyAttributeSchema(form);
              if (validationError) {
                failSchemas(validationError);
                return EMPTY;
              }
              return repo.saveSchema(form).pipe(
                tap((schema) => {
                  const current = store.schemas();
                  const index = current.findIndex(
                    (item) => item.type === schema.type && item.category === schema.category,
                  );
                  const next =
                    index >= 0
                      ? current.map((item, position) => (position === index ? schema : item))
                      : [schema, ...current];
                  patchState(store, {
                    schemas: next,
                    savingSchema: false,
                    error: null,
                    lastSchemaSaved: schema,
                  });
                  notificationService.showSuccess(`Esquema de "${schema.category}" guardado.`);
                }),
                catchError((error: Error) => {
                  failSchemas(error.message || 'No se pudo guardar el esquema.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        selectProduct(product: CatalogProduct): void {
          const schema =
            store
              .schemas()
              .find(
                (candidate) =>
                  candidate.type === 'producto' &&
                  candidate.category.toLowerCase() === product.category.toLowerCase(),
              ) ?? null;
          const values: CompanyAttributeValues = {};
          for (const [key, value] of Object.entries(product.attributes ?? {})) {
            if (
              typeof value === 'string' ||
              typeof value === 'number' ||
              typeof value === 'boolean'
            ) {
              values[key] = value;
            }
          }
          patchState(store, {
            selectedProductId: product.id,
            selectedSchema: schema,
            values,
            valuesError: null,
            valuesSaved: false,
          });
        },

        clearProduct(): void {
          patchState(store, {
            selectedProductId: null,
            selectedSchema: null,
            values: {},
            valuesError: null,
            valuesSaved: false,
          });
        },

        setValue(key: string, value: string | number | boolean): void {
          patchState(store, { values: { ...store.values(), [key]: value }, valuesSaved: false });
        },

        saveValues: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { savingValues: true, valuesError: null })),
            switchMap(() => {
              const productId = store.selectedProductId();
              if (!productId) {
                failValues('Selecciona un producto.');
                return EMPTY;
              }
              return repo.saveProductAttributes(productId, store.values()).pipe(
                tap(() => {
                  patchState(store, {
                    savingValues: false,
                    valuesError: null,
                    valuesSaved: true,
                  });
                  notificationService.showSuccess('Atributos del producto guardados.');
                }),
                catchError((error: Error) => {
                  failValues(error.message || 'No se pudieron guardar los atributos.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        acknowledgeSchemaSaved(): void {
          patchState(store, { lastSchemaSaved: null });
        },

        acknowledgeValuesSaved(): void {
          patchState(store, { valuesSaved: false });
        },
      };
    },
  ),
);
