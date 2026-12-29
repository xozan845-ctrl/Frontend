import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { ClienteLogistico, clienteHasLocation } from '../../models/cliente.model';
import type { MapVehicle, RouteTone } from '../../models/logistica.model';
import { CLIENTE_REPOSITORY } from '../../repositories/cliente.repository';
import type { ClientesState } from './clientes.state';

const initialState: ClientesState = {
  clientes: [],
  loading: false,
  error: null,
  query: '',
  selectedClienteId: null,
};
const TONES: readonly RouteTone[] = ['blue', 'green', 'amber', 'red'];

/** Clientes de logística de campo (ADR-100): lista, búsqueda y mapa. */
export const ClientesStore = signalStore(
  withState(initialState),
  withComputed(({ clientes, query, selectedClienteId }) => ({
    filteredClientes: computed(() => {
      const needle = query().trim().toLowerCase();
      if (!needle) return clientes();
      return clientes().filter((cliente) =>
        [cliente.name, cliente.address, cliente.phone, cliente.email]
          .join(' ')
          .toLowerCase()
          .includes(needle),
      );
    }),
    selectedCliente: computed(() => {
      const id = selectedClienteId();
      return id ? (clientes().find((cliente) => cliente.id === id) ?? null) : null;
    }),
    totalClientes: computed(() => clientes().length),
    geolocatedCount: computed(
      () => clientes().filter((cliente) => clienteHasLocation(cliente)).length,
    ),
    mapMarkers: computed<readonly MapVehicle[]>(() =>
      clientes()
        .filter((cliente) => clienteHasLocation(cliente))
        .map((cliente, index) => ({
          id: cliente.id,
          label: cliente.name,
          tone: TONES[index % TONES.length],
          lat: cliente.lat as number,
          lng: cliente.lng as number,
        })),
    ),
  })),
  withMethods(
    (
      store,
      clienteRepo = inject(CLIENTE_REPOSITORY),
      notification = inject(NotificationService),
    ) => ({
      load: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() =>
            clienteRepo.list().pipe(
              tap((clientes: ClienteLogistico[]) => {
                const current = store.selectedClienteId();
                patchState(store, {
                  clientes,
                  selectedClienteId: clientes.some((c) => c.id === current)
                    ? current
                    : (clientes[0]?.id ?? null),
                  loading: false,
                  error: null,
                });
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar los clientes.';
                patchState(store, { loading: false, error: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      setQuery(query: string): void {
        patchState(store, { query });
      },
      selectCliente(clienteId: string | null): void {
        patchState(store, { selectedClienteId: clienteId });
      },
      clearError(): void {
        patchState(store, { error: null });
      },
      reset(): void {
        patchState(store, initialState);
      },
    }),
  ),
);
