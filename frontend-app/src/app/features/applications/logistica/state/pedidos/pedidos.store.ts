import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { Pedido } from '../../models/pedido.model';
import { PEDIDO_REPOSITORY } from '../../repositories/pedido.repository';
import type { PedidosState } from './pedidos.state';

const initialState: PedidosState = {
  pedidos: [],
  loading: false,
  error: null,
  selectedPedidoId: null,
  statusFilter: null,
  savingId: null,
};

/** Pedidos de logística de campo (ADR-99): lista, filtra y avanza estados. */
export const PedidosStore = signalStore(
  withState(initialState),
  withComputed(({ pedidos, selectedPedidoId, statusFilter }) => ({
    filteredPedidos: computed(() => {
      const status = statusFilter();
      return status ? pedidos().filter((pedido) => pedido.status === status) : pedidos();
    }),
    selectedPedido: computed(() => {
      const id = selectedPedidoId();
      return id ? (pedidos().find((pedido) => pedido.id === id) ?? null) : null;
    }),
    totalPedidos: computed(() => pedidos().length),
    openCount: computed(
      () =>
        pedidos().filter((pedido) => pedido.status === 'pendiente' || pedido.status === 'asignado')
          .length,
    ),
    inTransitCount: computed(
      () => pedidos().filter((pedido) => pedido.status === 'en_camino').length,
    ),
    deliveredCount: computed(
      () => pedidos().filter((pedido) => pedido.status === 'entregado').length,
    ),
  })),
  withMethods(
    (
      store,
      pedidoRepo = inject(PEDIDO_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      load: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() =>
            pedidoRepo.list().pipe(
              tap((pedidos) => {
                const current = store.selectedPedidoId();
                const selected = pedidos.some((pedido) => pedido.id === current)
                  ? current
                  : (pedidos[0]?.id ?? null);
                patchState(store, {
                  pedidos,
                  selectedPedidoId: selected,
                  loading: false,
                  error: null,
                });
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar los pedidos.';
                patchState(store, { loading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),

      selectPedido(pedidoId: string | null): void {
        patchState(store, { selectedPedidoId: pedidoId });
      },

      setStatusFilter(status: string | null): void {
        patchState(store, { statusFilter: status });
      },

      changeStatus: rxMethod<{ id: string; status: string; reason?: string }>(
        pipe(
          tap(({ id }) => patchState(store, { savingId: id, error: null })),
          switchMap(({ id, status, reason }) =>
            pedidoRepo.changeStatus(id, status, reason).pipe(
              tap((updated: Pedido) => {
                patchState(store, {
                  savingId: null,
                  error: null,
                  pedidos: store
                    .pedidos()
                    .map((pedido) => (pedido.id === updated.id ? updated : pedido)),
                });
                notificationService.showSuccess('Estado del pedido actualizado.');
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo actualizar el pedido.';
                patchState(store, { savingId: null, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),

      clearError(): void {
        patchState(store, { error: null });
      },

      reset(): void {
        patchState(store, initialState);
      },
    }),
  ),
);
