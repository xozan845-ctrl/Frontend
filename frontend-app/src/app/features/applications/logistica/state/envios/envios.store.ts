import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { AuthStore } from '../../../auth/public-api';
import { FiltrosEnvio, Shipment, ShipmentProvider } from '../../models/envio.model';
import { ENVIO_REPOSITORY } from '../../repositories/envio.repository';
import type { EnviosState } from './envios.state';

const initialState: EnviosState = {
  shipments: [],
  loading: false,
  error: null,
  statusFilter: '',
  assigningId: null,
  advancingId: null,
  companyFilter: '',
  businessFilter: '',
  pageSize: 20,
  loadingMore: false,
  hasMore: false,
  nextCursor: null,
};

/**
 * Envíos de logística (ADR-37): admin ve todas las guías; el empresario ve las
 * de su empresa. Incluye asignación de flota y avance de estado.
 */
export const EnviosStore = signalStore(
  withState(initialState),
  withComputed(({ shipments, statusFilter }) => ({
    /** Lista filtrada por estado; el derivado vive en el store (`R-ST-3`). */
    filteredShipments: computed(() => {
      const status = statusFilter();
      return status ? shipments().filter((shipment) => shipment.status === status) : shipments();
    }),
  })),
  withMethods(
    (
      store,
      envioRepo = inject(ENVIO_REPOSITORY),
      authStore = inject(AuthStore),
      notificationService = inject(NotificationService),
    ) => {
      const isAdmin = (): boolean => {
        const role = authStore.user()?.role;
        return role === 'admin' || role === 'super_admin';
      };

      const filtrosActuales = (cursor?: string): FiltrosEnvio => ({
        ...(store.statusFilter() ? { estado: store.statusFilter() } : {}),
        ...(store.companyFilter().trim() ? { empresaId: store.companyFilter().trim() } : {}),
        ...(store.businessFilter().trim() ? { negocioId: store.businessFilter().trim() } : {}),
        limite: store.pageSize(),
        ...(cursor ? { cursor } : {}),
      });

      const load = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() => {
            const role = authStore.user()?.role;
            if (role !== 'admin' && role !== 'super_admin' && role !== 'empresario') {
              patchState(store, {
                loading: false,
                error: 'Tu rol no puede consultar envíos.',
              });
              return EMPTY;
            }
            const filtros = filtrosActuales();
            return (isAdmin() ? envioRepo.listAdmin(filtros) : envioRepo.listCompany(filtros)).pipe(
              tap((shipments) => {
                const last = shipments[shipments.length - 1];
                patchState(store, {
                  shipments,
                  loading: false,
                  error: null,
                  hasMore: shipments.length >= store.pageSize(),
                  nextCursor: last?.id ?? null,
                });
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar los envíos.';
                patchState(store, { loading: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            );
          }),
        ),
      );

      const loadMore = rxMethod<void>(
        pipe(
          tap(() => {
            if (!store.hasMore() || store.loadingMore() || !store.nextCursor()) return;
            patchState(store, { loadingMore: true, error: null });
          }),
          switchMap(() => {
            const cursor = store.nextCursor();
            if (!cursor || !store.hasMore() || !store.loadingMore()) return EMPTY;
            const filtros = filtrosActuales(cursor);
            return (isAdmin() ? envioRepo.listAdmin(filtros) : envioRepo.listCompany(filtros)).pipe(
              tap((nuevas: Shipment[]) => {
                const existentes = new Map(store.shipments().map((item) => [item.id, item]));
                for (const item of nuevas) existentes.set(item.id, item);
                const shipments = [...existentes.values()];
                const last = nuevas[nuevas.length - 1];
                patchState(store, {
                  shipments,
                  loadingMore: false,
                  error: null,
                  hasMore: nuevas.length >= store.pageSize(),
                  nextCursor: last?.id ?? store.nextCursor(),
                });
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar más envíos.';
                patchState(store, { loadingMore: false, error: message });
                notificationService.showError(message);
                return EMPTY;
              }),
            );
          }),
        ),
      );

      return {
        /** Carga los envíos según el rol de la sesión. */
        load,
        /** Carga la siguiente página keyset usando el último id como cursor. */
        loadMore,

        /** Asigna la flota de un envío híbrido. */
        assignProvider: rxMethod<{ id: string; provider: ShipmentProvider }>(
          pipe(
            tap(({ id }) => patchState(store, { assigningId: id, error: null })),
            switchMap(({ id, provider }) =>
              envioRepo.assignProvider(id, provider).pipe(
                tap((updated) => {
                  patchState(store, {
                    assigningId: null,
                    error: null,
                    shipments: store
                      .shipments()
                      .map((shipment) =>
                        shipment.id === updated.id ? { ...shipment, ...updated } : shipment,
                      ),
                  });
                  notificationService.showSuccess('Flota asignada al envío.');
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudo asignar la flota.';
                  patchState(store, { assigningId: null, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        /** Avanza el estado de un envío. */
        advanceStatus: rxMethod<{ id: string; status: string; reason?: string }>(
          pipe(
            tap(({ id }) => patchState(store, { advancingId: id, error: null })),
            switchMap(({ id, status, reason }) =>
              envioRepo.advanceStatus(id, status, reason).pipe(
                tap((updated) => {
                  patchState(store, {
                    advancingId: null,
                    error: null,
                    shipments: store
                      .shipments()
                      .map((shipment) =>
                        shipment.id === updated.id ? { ...shipment, ...updated } : shipment,
                      ),
                  });
                  notificationService.showSuccess('Estado del envío actualizado.');
                }),
                catchError((err: Error) => {
                  const message = err.message || 'No se pudo actualizar el estado del envío.';
                  patchState(store, { advancingId: null, error: message });
                  notificationService.showError(message);
                  return EMPTY;
                }),
              ),
            ),
          ),
        ),

        /** Aplica el filtro por estado de la lista (`''` = todas). */
        setStatusFilter(statusFilter: string): void {
          patchState(store, { statusFilter });
        },

        setCompanyFilter(companyFilter: string): void {
          patchState(store, { companyFilter });
        },

        setBusinessFilter(businessFilter: string): void {
          patchState(store, { businessFilter });
        },

        setPageSize(pageSize: number): void {
          patchState(store, { pageSize: Math.max(1, Math.min(200, Math.trunc(pageSize))) });
        },

        clearError(): void {
          patchState(store, { error: null });
        },

        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
