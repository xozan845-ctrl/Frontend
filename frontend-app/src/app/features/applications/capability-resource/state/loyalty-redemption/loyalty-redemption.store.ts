import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom, forkJoin } from 'rxjs';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { LoyaltyRedemptionState } from './loyalty-redemption.state';

const initialState: LoyaltyRedemptionState = {
  cards: [],
  rewards: [],
  loading: false,
  saving: false,
  error: null,
  success: null,
};

/** Canje de recompensas por puntos de una tarjeta (`POST /fidelizacion/canjes`). */
export const LoyaltyRedemptionStore = signalStore(
  withState(initialState),
  withMethods((store, repository = inject(CAPABILITY_RESOURCE_REPOSITORY)) => {
    const load = async (): Promise<void> => {
      patchState(store, { loading: true, error: null });
      try {
        const [cards, rewards] = await firstValueFrom(
          forkJoin([
            repository.list('/fidelizacion/tarjetas'),
            repository.list('/fidelizacion/recompensas'),
          ]),
        );
        patchState(store, { cards, rewards, loading: false, error: null });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'No se pudo cargar el canje.';
        patchState(store, { loading: false, error: message });
      }
    };

    return {
      load,

      async redeem(cardId: string, rewardId: string, quantity: number): Promise<boolean> {
        patchState(store, { saving: true, error: null, success: null });
        try {
          await firstValueFrom(
            repository.create('/fidelizacion/canjes', {
              tarjeta_id: cardId,
              recompensa_id: rewardId,
              cantidad: quantity,
            }),
          );
          patchState(store, {
            saving: false,
            success: 'Canje registrado correctamente.',
          });
          return true;
        } catch (error) {
          const message = error instanceof Error ? error.message : 'No se pudo registrar el canje.';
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
