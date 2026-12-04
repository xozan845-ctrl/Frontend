import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { LoyaltyProgramState } from './loyalty-program.state';

const initialState: LoyaltyProgramState = {
  program: null,
  loading: false,
  saving: false,
  error: null,
};

/** Programa de fidelización del tenant (GET/PUT `/fidelizacion/programa`). */
export const LoyaltyProgramStore = signalStore(
  withState(initialState),
  withMethods((store, repository = inject(CAPABILITY_RESOURCE_REPOSITORY)) => {
    const load = async (): Promise<void> => {
      patchState(store, { loading: true, error: null });
      try {
        const rows = await firstValueFrom(repository.list('/fidelizacion/programa'));
        patchState(store, { program: rows[0] ?? null, loading: false, error: null });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo cargar el programa.';
        patchState(store, { loading: false, error: message });
      }
    };

    return {
      load,

      async save(payload: Record<string, unknown>): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          await firstValueFrom(repository.action('PUT', '/fidelizacion/programa', payload));
          patchState(store, { saving: false });
          await load();
          return true;
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'No se pudo guardar el programa.';
          patchState(store, { saving: false, error: message });
          return false;
        }
      },

      reset(): void {
        patchState(store, initialState);
      },
    };
  }),
);
