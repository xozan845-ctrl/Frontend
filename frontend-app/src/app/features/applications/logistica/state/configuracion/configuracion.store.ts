import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { CambioConfiguracionInput, ConfiguracionLogistica } from '../../models/configuracion.model';
import { CONFIGURACION_REPOSITORY } from '../../repositories/configuracion.repository';
import type { ConfiguracionState } from './configuracion.state';

const initialState: ConfiguracionState = {
  configuracion: null,
  loading: false,
  saving: false,
  error: null,
  actionError: null,
};

/** Configuración operativa de logística (ADR-103): carga y guardado parcial. */
export const ConfiguracionStore = signalStore(
  withState(initialState),
  withComputed(({ configuracion }) => ({
    isConfigured: computed(() => configuracion()?.configurada === true),
    operationName: computed(() => configuracion()?.nombreOperacion ?? '—'),
    contactSummary: computed(() => {
      const data = configuracion();
      if (!data) return '—';
      return (
        [data.telefonoContacto, data.correoContacto].filter(Boolean).join(' · ') || 'Sin contacto'
      );
    }),
    cutoffLabel: computed(() => configuracion()?.horaCorte || 'Sin hora de corte'),
    enabledOptionsCount: computed(() => {
      const data = configuracion();
      if (!data) return 0;
      return Number(data.permitirContraentrega) + Number(data.notificarIncidencias);
    }),
  })),
  withMethods(
    (
      store,
      configRepo = inject(CONFIGURACION_REPOSITORY),
      notification = inject(NotificationService),
    ) => ({
      load: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() =>
            configRepo.obtener().pipe(
              tap((configuracion) =>
                patchState(store, { configuracion, loading: false, error: null }),
              ),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo cargar la configuración.';
                patchState(store, { loading: false, error: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      save: rxMethod<CambioConfiguracionInput>(
        pipe(
          tap(() => patchState(store, { saving: true, actionError: null })),
          switchMap((cambio) =>
            configRepo.actualizar(cambio).pipe(
              tap((configuracion: ConfiguracionLogistica) => {
                patchState(store, {
                  configuracion,
                  saving: false,
                  actionError: null,
                });
                notification.showSuccess('Configuración guardada.');
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo guardar la configuración.';
                patchState(store, { saving: false, actionError: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      clearActionError(): void {
        patchState(store, { actionError: null });
      },
      reset(): void {
        patchState(store, initialState);
      },
    }),
  ),
);
