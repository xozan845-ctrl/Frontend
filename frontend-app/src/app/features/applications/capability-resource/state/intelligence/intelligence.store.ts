import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { ResourceRow } from '../../models/resource-config.model';
import type { IntelligenceState } from './intelligence.state';

const initialState: IntelligenceState = { panels: [], loading: false, error: null };

const PANELS: readonly { key: string; label: string; endpoint: string }[] = [
  { key: 'resumen', label: 'Resumen del negocio', endpoint: '/inteligencia/resumen' },
  { key: 'demanda', label: 'Demanda', endpoint: '/inteligencia/demanda' },
  { key: 'tendencias', label: 'Tendencias', endpoint: '/inteligencia/tendencias' },
  { key: 'anomalias', label: 'Anomalías', endpoint: '/inteligencia/anomalias' },
  { key: 'mapa-calor', label: 'Mapa de calor', endpoint: '/inteligencia/mapa-calor' },
  { key: 'score', label: 'Score del vendedor', endpoint: '/inteligencia/me/score' },
];

/** Panel de inteligencia de mercado: varios objetos del backend en tarjetas. */
export const IntelligenceStore = signalStore(
  withState(initialState),
  withMethods((store, repository = inject(CAPABILITY_RESOURCE_REPOSITORY)) => ({
    async load(force = false): Promise<void> {
      if (!force && store.panels().length) return;
      patchState(store, { loading: true, error: null });
      try {
        const responses = await firstValueFrom(
          forkJoin(
            PANELS.map((panel) =>
              repository.list(panel.endpoint).pipe(catchError(() => of([] as ResourceRow[]))),
            ),
          ),
        );
        patchState(store, {
          panels: PANELS.map((panel, index) => ({
            key: panel.key,
            label: panel.label,
            rows: responses[index],
          })),
          loading: false,
          error: null,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'No se pudo cargar la inteligencia.';
        patchState(store, { loading: false, error: message });
      }
    },

    reset(): void {
      patchState(store, initialState);
    },
  })),
);
