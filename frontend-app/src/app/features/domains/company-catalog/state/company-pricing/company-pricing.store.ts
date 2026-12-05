import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  validateCompanyPriceItem,
  validateCompanyPriceList,
  type CompanyPriceItemFormValue,
  type CompanyPriceListFormValue,
} from '../../models/company-pricing.model';
import { COMPANY_PRICING_REPOSITORY } from '../../repositories/company-pricing.repository';
import type { CompanyPricingState } from './company-pricing.state';

const initialState: CompanyPricingState = {
  lists: [],
  listsLoading: false,
  listsError: null,
  savingList: false,
  lastListSaved: null,
  selectedListId: null,
  prices: [],
  pricesLoading: false,
  pricesError: null,
  savingPrice: false,
  lastPriceSaved: null,
  lastPriceRemovedId: null,
};

/**
 * Listas de precio y precios por producto (`/catalog/listas-precio`).
 * Cada mutación se confirma con la respuesta del API; la lista seleccionada
 * conserva sus precios en estado para editar sin recargar toda la pantalla.
 */
export const CompanyPricingStore = signalStore(
  withState(initialState),
  withComputed(({ lists, prices, selectedListId }) => ({
    listCount: computed(() => lists().length),
    activeListCount: computed(() => lists().filter((list) => list.active).length),
    hasLists: computed(() => lists().length > 0),
    selectedList: computed(() => lists().find((list) => list.id === selectedListId()) ?? null),
    priceCount: computed(() => prices().length),
    hasPrices: computed(() => prices().length > 0),
  })),
  withMethods(
    (
      store,
      repo = inject(COMPANY_PRICING_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => {
      const failLists = (message: string) => {
        patchState(store, { listsLoading: false, savingList: false, listsError: message });
        notificationService.showError(message);
      };

      const failPrices = (message: string) => {
        patchState(store, { pricesLoading: false, savingPrice: false, pricesError: message });
        notificationService.showError(message);
      };

      return {
        loadLists: rxMethod<void>(
          pipe(
            tap(() => patchState(store, { listsLoading: true, listsError: null })),
            switchMap(() =>
              repo.listPriceLists().pipe(
                tap((lists) => {
                  const selected = store.selectedListId();
                  const stillExists = lists.some((list) => list.id === selected);
                  patchState(store, {
                    lists,
                    listsLoading: false,
                    listsError: null,
                    ...(stillExists ? {} : { selectedListId: null, prices: [] }),
                  });
                }),
                catchError((error: Error) => {
                  failLists(error.message || 'No se pudieron cargar las listas de precio.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        createList: rxMethod<CompanyPriceListFormValue>(
          pipe(
            tap(() => patchState(store, { savingList: true, listsError: null })),
            switchMap((form) => {
              const validationError = validateCompanyPriceList(form);
              if (validationError) {
                failLists(validationError);
                return EMPTY;
              }
              return repo.createPriceList(form).pipe(
                tap((list) => {
                  patchState(store, {
                    lists: [list, ...store.lists()],
                    savingList: false,
                    listsError: null,
                    lastListSaved: list,
                  });
                  notificationService.showSuccess(`Lista "${list.name}" creada.`);
                }),
                catchError((error: Error) => {
                  failLists(error.message || 'No se pudo crear la lista de precio.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        updateList: rxMethod<{ id: string; form: CompanyPriceListFormValue }>(
          pipe(
            tap(() => patchState(store, { savingList: true, listsError: null })),
            switchMap(({ id, form }) => {
              const validationError = validateCompanyPriceList(form);
              if (validationError) {
                failLists(validationError);
                return EMPTY;
              }
              return repo.updatePriceList(id, form).pipe(
                tap((list) => {
                  patchState(store, {
                    lists: store.lists().map((current) => (current.id === id ? list : current)),
                    savingList: false,
                    listsError: null,
                    lastListSaved: list,
                  });
                  notificationService.showSuccess(`Lista "${list.name}" actualizada.`);
                }),
                catchError((error: Error) => {
                  failLists(error.message || 'No se pudo actualizar la lista de precio.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        selectList(listId: string): void {
          patchState(store, { selectedListId: listId, prices: [], pricesError: null });
        },

        clearSelection(): void {
          patchState(store, { selectedListId: null, prices: [], pricesError: null });
        },

        loadPrices: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { pricesLoading: true, pricesError: null })),
            switchMap((listId) =>
              repo.listPrices(listId).pipe(
                tap((prices) =>
                  patchState(store, { prices, pricesLoading: false, pricesError: null }),
                ),
                catchError((error: Error) => {
                  failPrices(error.message || 'No se pudieron cargar los precios de la lista.');
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        createPrice: rxMethod<CompanyPriceItemFormValue>(
          pipe(
            tap(() => patchState(store, { savingPrice: true, pricesError: null })),
            switchMap((form) => {
              const listId = store.selectedListId();
              if (!listId) {
                failPrices('Selecciona una lista de precio.');
                return EMPTY;
              }
              const validationError = validateCompanyPriceItem(form);
              if (validationError) {
                failPrices(validationError);
                return EMPTY;
              }
              return repo.createPrice(listId, form).pipe(
                tap((price) => {
                  patchState(store, {
                    prices: [price, ...store.prices()],
                    savingPrice: false,
                    pricesError: null,
                    lastPriceSaved: price,
                  });
                  notificationService.showSuccess('Precio agregado a la lista.');
                }),
                catchError((error: Error) => {
                  failPrices(error.message || 'No se pudo agregar el precio.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        updatePrice: rxMethod<{ id: string; form: CompanyPriceItemFormValue }>(
          pipe(
            tap(() => patchState(store, { savingPrice: true, pricesError: null })),
            switchMap(({ id, form }) => {
              const listId = store.selectedListId();
              if (!listId) {
                failPrices('Selecciona una lista de precio.');
                return EMPTY;
              }
              const validationError = validateCompanyPriceItem(form);
              if (validationError) {
                failPrices(validationError);
                return EMPTY;
              }
              return repo.updatePrice(listId, id, form).pipe(
                tap((price) => {
                  patchState(store, {
                    prices: store.prices().map((current) => (current.id === id ? price : current)),
                    savingPrice: false,
                    pricesError: null,
                    lastPriceSaved: price,
                  });
                  notificationService.showSuccess('Precio actualizado.');
                }),
                catchError((error: Error) => {
                  failPrices(error.message || 'No se pudo actualizar el precio.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        deletePrice: rxMethod<string>(
          pipe(
            tap(() => patchState(store, { savingPrice: true, pricesError: null })),
            switchMap((priceId) => {
              const listId = store.selectedListId();
              if (!listId) {
                failPrices('Selecciona una lista de precio.');
                return EMPTY;
              }
              return repo.deletePrice(listId, priceId).pipe(
                tap(() => {
                  patchState(store, {
                    prices: store.prices().filter((price) => price.id !== priceId),
                    savingPrice: false,
                    pricesError: null,
                    lastPriceRemovedId: priceId,
                  });
                  notificationService.showSuccess('Precio eliminado.');
                }),
                catchError((error: Error) => {
                  failPrices(error.message || 'No se pudo eliminar el precio.');
                  return EMPTY;
                }),
              );
            }),
          ),
        ),

        acknowledgeLastListSaved(): void {
          patchState(store, { lastListSaved: null });
        },

        acknowledgeLastPriceSaved(): void {
          patchState(store, { lastPriceSaved: null });
        },

        acknowledgePriceRemoved(): void {
          patchState(store, { lastPriceRemovedId: null });
        },
      };
    },
  ),
);
