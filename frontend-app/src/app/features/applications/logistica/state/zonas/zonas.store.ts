import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification/notification.service';
import { CambioZonaInput, NuevaZonaInput, Zona, ZonaStatusFilter } from '../../models/zona.model';
import { ZONA_REPOSITORY } from '../../repositories/zona.repository';
import type { ZonasState } from './zonas.state';

const initialState: ZonasState = {
  zonas: [],
  loading: false,
  saving: false,
  error: null,
  actionError: null,
  query: '',
  statusFilter: 'all',
  selectedZonaId: null,
};

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

function sortZonas(zonas: Zona[]): Zona[] {
  return [...zonas].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** Zonas de cobertura logística (ADR-0068): CRUD tenant-safe con búsqueda y filtros. */
export const ZonasStore = signalStore(
  withState(initialState),
  withComputed(({ zonas, query, statusFilter, selectedZonaId }) => ({
    filteredZonas: computed(() => {
      const needle = normalize(query().trim());
      const status = statusFilter();
      return zonas().filter((zona) => {
        const matchesStatus =
          status === 'all' || (status === 'activa' ? zona.activo : !zona.activo);
        if (!matchesStatus) return false;
        if (!needle) return true;
        return [zona.nombre, zona.codigo].map(normalize).some((value) => value.includes(needle));
      });
    }),
    selectedZona: computed(() => {
      const id = selectedZonaId();
      return id ? (zonas().find((zona) => zona.id === id) ?? null) : null;
    }),
    totalZonas: computed(() => zonas().length),
    activeCount: computed(() => zonas().filter((zona) => zona.activo).length),
    inactiveCount: computed(() => zonas().filter((zona) => !zona.activo).length),
  })),
  withMethods(
    (store, zonaRepo = inject(ZONA_REPOSITORY), notification = inject(NotificationService)) => ({
      load: rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loading: true, error: null })),
          switchMap(() =>
            zonaRepo.list().pipe(
              tap((zonas) => {
                const current = store.selectedZonaId();
                const selected = zonas.some((zona) => zona.id === current)
                  ? current
                  : (zonas[0]?.id ?? null);
                patchState(store, {
                  zonas: sortZonas(zonas),
                  selectedZonaId: selected,
                  loading: false,
                  error: null,
                });
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudieron cargar las zonas.';
                patchState(store, { loading: false, error: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      create: rxMethod<NuevaZonaInput>(
        pipe(
          tap(() => patchState(store, { saving: true, actionError: null })),
          switchMap((input) =>
            zonaRepo.create(input).pipe(
              tap((zona) => {
                patchState(store, {
                  zonas: sortZonas([...store.zonas(), zona]),
                  selectedZonaId: zona.id,
                  saving: false,
                  actionError: null,
                });
                notification.showSuccess('Zona creada.');
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo crear la zona.';
                patchState(store, { saving: false, actionError: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      update: rxMethod<{ id: string; cambios: CambioZonaInput }>(
        pipe(
          tap(() => patchState(store, { saving: true, actionError: null })),
          switchMap(({ id, cambios }) =>
            zonaRepo.update(id, cambios).pipe(
              tap((actualizada) => {
                patchState(store, {
                  zonas: sortZonas(
                    store.zonas().map((zona) => (zona.id === actualizada.id ? actualizada : zona)),
                  ),
                  saving: false,
                  actionError: null,
                });
                notification.showSuccess('Zona actualizada.');
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo actualizar la zona.';
                patchState(store, { saving: false, actionError: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      remove: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { saving: true, actionError: null })),
          switchMap((id) =>
            zonaRepo.remove(id).pipe(
              map(() => id),
              tap((eliminadaId) => {
                const restantes = store.zonas().filter((zona) => zona.id !== eliminadaId);
                const current = store.selectedZonaId();
                patchState(store, {
                  zonas: restantes,
                  selectedZonaId: current === eliminadaId ? (restantes[0]?.id ?? null) : current,
                  saving: false,
                  actionError: null,
                });
                notification.showSuccess('Zona eliminada.');
              }),
              catchError((err: Error) => {
                const message = err.message || 'No se pudo eliminar la zona.';
                patchState(store, { saving: false, actionError: message });
                notification.showError(message);
                return EMPTY;
              }),
            ),
          ),
        ),
      ),
      selectZona(id: string | null): void {
        patchState(store, { selectedZonaId: id, actionError: null });
      },
      setQuery(query: string): void {
        patchState(store, { query });
      },
      setStatusFilter(status: ZonaStatusFilter): void {
        patchState(store, { statusFilter: status });
      },
      clearActionError(): void {
        patchState(store, { actionError: null });
      },
      reset(): void {
        patchState(store, initialState);
      },
    }),
  ),
);
