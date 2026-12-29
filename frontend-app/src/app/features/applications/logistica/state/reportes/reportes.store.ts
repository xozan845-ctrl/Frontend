import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { REPORTE_REPOSITORY } from '../../repositories/reporte.repository';
import type { ReportesState } from './reportes.state';

const initialState: ReportesState = { resumen: null, loading: false, error: null };

/** Reportes de logística (ADR-101): carga y deriva porcentajes por estado. */
export const ReportesStore = signalStore(
  withState(initialState),
  withComputed(({ resumen }) => ({
    total: computed(() => resumen()?.totalShipments ?? 0),
    deliveredPercent: computed(() => {
      const data = resumen();
      return data && data.totalShipments > 0
        ? Math.round((data.entregada / data.totalShipments) * 100)
        : 0;
    }),
    statusBreakdown: computed(() => {
      const data = resumen();
      if (!data) return [];
      const total = data.totalShipments;
      const percent = (count: number): number =>
        total > 0 ? Math.round((count / total) * 100) : 0;
      return [
        {
          status: 'en_preparacion',
          label: 'En preparación',
          count: data.enPreparacion,
          percent: percent(data.enPreparacion),
          tone: 'amber' as const,
        },
        {
          status: 'enviada',
          label: 'Enviadas',
          count: data.enviada,
          percent: percent(data.enviada),
          tone: 'blue' as const,
        },
        {
          status: 'entregada',
          label: 'Entregadas',
          count: data.entregada,
          percent: percent(data.entregada),
          tone: 'green' as const,
        },
        {
          status: 'cancelada',
          label: 'Canceladas',
          count: data.cancelada,
          percent: percent(data.cancelada),
          tone: 'red' as const,
        },
      ];
    }),
  })),
  withMethods(
    (store, repo = inject(REPORTE_REPOSITORY), notification = inject(NotificationService)) => ({
      load: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() =>
            repo.resumen().pipe(
              tap((resumen) => patchState(store, { resumen, loading: false, error: null })),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo cargar el reporte.';
                patchState(store, { loading: false, error: message });
                notification.showError(message);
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
