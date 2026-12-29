import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { forkJoin, Observable, of, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import { AuthStore } from '../../../auth/public-api';
import { adaptDashboardSnapshot } from '../../adapters/dashboard/logistica-dashboard.adapter';
import { ALL_ZONES, LOGISTICA_DATES } from '../../constants/logistica.constants';
import { ENVIO_REPOSITORY } from '../../repositories/envio.repository';
import { INCIDENCIA_REPOSITORY } from '../../repositories/incidencia.repository';
import { PERSONAL_REPOSITORY } from '../../repositories/personal.repository';
import { RUTA_REPOSITORY } from '../../repositories/ruta.repository';
import type { LogisticaDashboardState } from './logistica-dashboard.state';

const initialState: LogisticaDashboardState = {
  loading: false,
  error: null,
  zoneFilter: ALL_ZONES,
  dateLabel: LOGISTICA_DATES[0],
  kpis: [],
  delivery: [],
  deliveryTotal: 0,
  couriers: [],
  orders: [],
  clients: [],
  routes: [],
  vehicles: [],
};

/** Filtra por zona; "Todas las zonas" devuelve la lista completa. */
function filterByZone<T extends { zone: string }>(items: readonly T[], zone: string): T[] {
  return zone === ALL_ZONES ? [...items] : items.filter((item) => item.zone === zone);
}

/**
 * Estado del tablero de logística (ADR-25): carga envíos, rutas, personal e
 * incidencias reales desde Core Engine, los normaliza con el adapter del
 * tablero y mantiene los filtros de zona y fecha (`R-ST-3`, `R-AR-23`).
 */
export const LogisticaDashboardStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    filteredOrders: computed(() => filterByZone(store.orders(), store.zoneFilter())),
    filteredClients: computed(() => filterByZone(store.clients(), store.zoneFilter())),
    activeCouriers: computed(
      () => store.couriers().filter((courier) => courier.status !== 'disponible').length,
    ),
    hasZoneFilter: computed(() => store.zoneFilter() !== ALL_ZONES),
  })),
  withMethods(
    (
      store,
      envioRepo = inject(ENVIO_REPOSITORY),
      rutaRepo = inject(RUTA_REPOSITORY),
      personalRepo = inject(PERSONAL_REPOSITORY),
      incidenciaRepo = inject(INCIDENCIA_REPOSITORY),
      authStore = inject(AuthStore),
      notificationService = inject(NotificationService),
      capabilities = inject(CapabilitiesStore),
    ) => {
      const load = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() => {
            const role = authStore.user()?.role;
            const isAdmin = role === 'admin' || role === 'super_admin';
            const errors: string[] = [];
            // Un tenant sin `operacion_campo`/`logistica_rutas` no debe romper el
            // tablero entero: se omite la fuente si el manifiesto la excluye y,
            // si falla, se degrada a lista vacía conservando el resto.
            const canSee = (features: readonly string[]): boolean =>
              !capabilities.ready() || capabilities.hasAnyFeature(features);
            const safe = <T>(
              loadSource: () => Observable<T[]>,
              enabled: boolean,
            ): Observable<T[]> =>
              enabled
                ? loadSource().pipe(
                    catchError((error: Error) => {
                      errors.push(error.message || 'No se pudo cargar una sección del tablero.');
                      return of([] as T[]);
                    }),
                  )
                : of([] as T[]);
            return forkJoin({
              shipments: safe(
                () => (isAdmin ? envioRepo.listAdmin() : envioRepo.listCompany()),
                canSee(['fulfillment.delivery', 'logistica.guias']),
              ),
              routes: safe(() => rutaRepo.list(), canSee(['logistica.rutas'])),
              employees: safe(() => personalRepo.list(), canSee(['campo.personal'])),
              incidents: safe(() => incidenciaRepo.list(), canSee(['campo.incidencias'])),
            }).pipe(
              tap((snapshot) => {
                const message =
                  errors.length > 0
                    ? errors.length === 1
                      ? errors[0]
                      : 'No se pudieron cargar todas las secciones del tablero de logística.'
                    : null;
                patchState(store, {
                  ...adaptDashboardSnapshot(snapshot),
                  loading: false,
                  error: message,
                });
                if (message) notificationService.showError(message);
              }),
            );
          }),
        ),
      );

      return {
        load,

        /** Aplica el filtro de zona del encabezado. */
        setZoneFilter(zone: string): void {
          patchState(store, { zoneFilter: zone });
        },

        /** Cambia la jornada mostrada en el selector de fecha. */
        setDateLabel(dateLabel: string): void {
          patchState(store, { dateLabel });
        },
      };
    },
  ),
);
