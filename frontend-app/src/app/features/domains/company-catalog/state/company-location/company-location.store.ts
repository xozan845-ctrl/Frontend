import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  validateCompanyLocation,
  validateCompanyTransfer,
  type CompanyLocationFormValue,
  type CompanyTransferFormValue,
} from '../../models/company-location.model';
import { COMPANY_LOCATION_REPOSITORY } from '../../repositories/company-location.repository';
import type { CompanyLocationState } from './company-location.state';

const initialState: CompanyLocationState = {
  locations: [],
  loading: false,
  error: null,
  savingLocation: false,
  lastLocationSaved: null,
  selectedLocationId: null,
  stock: [],
  stockLoading: false,
  stockError: null,
  savingStock: false,
  lastStockSaved: null,
  transferring: false,
  transferError: null,
  transferSaved: false,
};

/** Ubicaciones, stock por ubicación y transferencias. */
export const CompanyLocationStore = signalStore(
  withState(initialState),
  withComputed(({ locations, stock, selectedLocationId }) => ({
    locationCount: computed(() => locations().length),
    hasLocations: computed(() => locations().length > 0),
    selectedLocation: computed(
      () => locations().find((location) => location.id === selectedLocationId()) ?? null,
    ),
    stockCount: computed(() => stock().length),
    hasStock: computed(() => stock().length > 0),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_LOCATION_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const fail = (message: string) => {
        patchState(store, { loading: false, savingLocation: false, error: message });
        notificationService.showError(message);
      };

      return {
        load: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { loading: true, error: null })),
            switchMap(() =>
              repo.list().pipe(
                tap((locations) => patchState(store, { locations, loading: false, error: null })),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudieron cargar las ubicaciones.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        create: rxMethod<CompanyLocationFormValue>(
          pipe(
            tap(() => patchState(store, { savingLocation: true, error: null })),
            switchMap((form) => {
              const validationError = validateCompanyLocation(form);
              if (validationError) {
                fail(validationError);
                return EMPTY;
              }
              return repo.create(form).pipe(
                tap((location) => {
                  patchState(store, {
                    locations: [location, ...store.locations()],
                    savingLocation: false,
                    error: null,
                    lastLocationSaved: location,
                  });
                  notificationService.showSuccess(`Ubicación "${location.name}" creada.`);
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo crear la ubicación.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        update: rxMethod<{ id: string; form: CompanyLocationFormValue }>(
          pipe(
            tap(() => patchState(store, { savingLocation: true, error: null })),
            switchMap(({ id, form }) => {
              const validationError = validateCompanyLocation(form);
              if (validationError) {
                fail(validationError);
                return EMPTY;
              }
              return repo.update(id, form).pipe(
                tap((location) => {
                  patchState(store, {
                    locations: store
                      .locations()
                      .map((current) => (current.id === id ? location : current)),
                    savingLocation: false,
                    error: null,
                    lastLocationSaved: location,
                  });
                  notificationService.showSuccess(`Ubicación "${location.name}" actualizada.`);
                }),
                catchError((error: Error) => {
                  fail(error.message || 'No se pudo actualizar la ubicación.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        selectLocation(locationId: string): void {
          patchState(store, { selectedLocationId: locationId, stock: [], stockError: null });
        },

        loadStock: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { stockLoading: true, stockError: null })),
            switchMap((locationId) =>
              repo.stockByLocation(locationId).pipe(
                tap((stock) => patchState(store, { stock, stockLoading: false, stockError: null })),
                catchError((error: Error) => {
                  patchState(store, {
                    stockLoading: false,
                    stockError: error.message || 'No se pudo cargar el stock.',
                  });
                  notificationService.showError(error.message || 'No se pudo cargar el stock.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        setStock: rxMethod<{ itemId: string; stock: number }>(
          pipe(
            tap(() => patchState(store, { savingStock: true, stockError: null })),
            switchMap(({ itemId, stock }) => {
              const locationId = store.selectedLocationId();
              if (!locationId) {
                patchState(store, { savingStock: false, stockError: 'Selecciona una ubicación.' });
                return EMPTY;
              }
              if (!Number.isInteger(stock) || stock < 0) {
                patchState(store, {
                  savingStock: false,
                  stockError: 'El stock debe ser un entero mayor o igual a cero.',
                });
                return EMPTY;
              }
              return repo.setStock(locationId, itemId, stock).pipe(
                tap((updated) => {
                  patchState(store, {
                    stock: store.stock().map((row) => (row.itemId === itemId ? updated : row)),
                    savingStock: false,
                    stockError: null,
                    lastStockSaved: updated,
                  });
                  notificationService.showSuccess('Stock actualizado.');
                }),
                catchError((error: Error) => {
                  patchState(store, {
                    savingStock: false,
                    stockError: error.message || 'No se pudo ajustar el stock.',
                  });
                  notificationService.showError(error.message || 'No se pudo ajustar el stock.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        transfer: rxMethod<CompanyTransferFormValue>(
          pipe(
            tap(() => patchState(store, { transferring: true, transferError: null })),
            switchMap((form) => {
              const validationError = validateCompanyTransfer(form);
              if (validationError) {
                patchState(store, { transferring: false, transferError: validationError });
                return EMPTY;
              }
              return repo.transfer(form).pipe(
                tap(() => {
                  patchState(store, {
                    transferring: false,
                    transferError: null,
                    transferSaved: true,
                  });
                  notificationService.showSuccess('Transferencia registrada.');
                }),
                catchError((error: Error) => {
                  const message = error.message || 'No se pudo transferir el stock.';
                  patchState(store, { transferring: false, transferError: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        acknowledgeLocationSaved(): void {
          patchState(store, { lastLocationSaved: null });
        },

        acknowledgeStockSaved(): void {
          patchState(store, { lastStockSaved: null });
        },

        acknowledgeTransferSaved(): void {
          patchState(store, { transferSaved: false });
        },
      };
    },
  ),
);
