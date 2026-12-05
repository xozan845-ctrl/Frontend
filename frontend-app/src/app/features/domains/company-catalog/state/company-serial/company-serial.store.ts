import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import type { CatalogProduct } from '../../../catalog/public-api';
import { buildSerialUnitView } from '../../adapters/company-serial/company-serial.adapter';
import {
  validateCompanySerialUnit,
  type CompanySerialUnitFormValue,
} from '../../models/company-serial.model';
import { COMPANY_SERIAL_REPOSITORY } from '../../repositories/company-serial.repository';
import type { CompanySerialState } from './company-serial.state';

const initialState: CompanySerialState = {
  selectedProductId: null,
  units: [],
  loading: false,
  error: null,
  saving: false,
  lastSaved: null,
  serializationEnabled: false,
  savingSerialization: false,
};

/** Series y serialización por producto. */
export const CompanySerialStore = signalStore(
  withState(initialState),
  withComputed(({ units }) => ({
    unitCount: computed(() => units().length),
    hasUnits: computed(() => units().length > 0),
    unitRows: computed(() => units().map((unit) => buildSerialUnitView(unit))),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_SERIAL_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const fail = (message: string) => {
        patchState(store, { loading: false, saving: false, error: message });
        notificationService.showError(message);
      };

      return {
        selectProduct(product: CatalogProduct): void {
          patchState(store, {
            selectedProductId: product.id,
            units: [],
            error: null,
            serializationEnabled: product.trackSerial ?? false,
          });
        },

        clearProduct(): void {
          patchState(store, {
            selectedProductId: null,
            units: [],
            error: null,
            serializationEnabled: false,
          });
        },

        load: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap((itemId) =>
              repo.list(itemId).pipe(
                tap((units) => patchState(store, { units, loading: false, error: null })),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudieron cargar las series.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        create: rxMethod<CompanySerialUnitFormValue>(
          pipe(
            tap(() => patchState(store, { saving: true, error: null })),
            switchMap((form) => {
              const itemId = store.selectedProductId();
              if (!itemId) {
                fail('Selecciona un producto.');
                return EMPTY;
              }
              const validationError = validateCompanySerialUnit(form);
              if (validationError) {
                fail(validationError);
                return EMPTY;
              }
              return repo.create(itemId, form).pipe(
                tap((unit) => {
                  patchState(store, {
                    units: [unit, ...store.units()],
                    saving: false,
                    error: null,
                    lastSaved: unit,
                  });
                  notificationService.showSuccess(`Serie ${unit.serial} registrada.`);
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo registrar la serie.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        update: rxMethod<{ id: string; form: CompanySerialUnitFormValue }>(
          pipe(
            tap(() => patchState(store, { saving: true, error: null })),
            switchMap(({ id, form }) => {
              const validationError = validateCompanySerialUnit(form);
              if (validationError) {
                fail(validationError);
                return EMPTY;
              }
              return repo.update(id, form).pipe(
                tap((unit) => {
                  patchState(store, {
                    units: store.units().map((current) => (current.id === id ? unit : current)),
                    saving: false,
                    error: null,
                    lastSaved: unit,
                  });
                  notificationService.showSuccess(`Serie ${unit.serial} actualizada.`);
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo actualizar la serie.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        toggleSerialization: rxMethod<boolean>(
          pipe(
            tap(() => patchState(store, { savingSerialization: true, error: null })),
            switchMap((active) => {
              const itemId = store.selectedProductId();
              if (!itemId) {
                patchState(store, { savingSerialization: false });
                return EMPTY;
              }
              return repo.setSerialization(itemId, active).pipe(
                tap((enabled) => {
                  patchState(store, {
                    serializationEnabled: enabled,
                    savingSerialization: false,
                    error: null,
                  });
                  notificationService.showSuccess(
                    enabled ? 'Serialización activada.' : 'Serialización desactivada.',
                  );
                }),
                catchError((error: Error) => {
                  patchState(store, { savingSerialization: false });
                  fail(error.message || 'No se pudo cambiar la serialización.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        acknowledgeSaved(): void {
          patchState(store, { lastSaved: null });
        },
      };
    },
  ),
);
