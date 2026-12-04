import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { DigitalDeliveriesState } from './digital-deliveries.state';

const initialState: DigitalDeliveriesState = {
  orderId: '',
  deliveries: [],
  loading: false,
  error: null,
};

/** Accesos digitales de una orden (`GET /pedidos/:id/entregas-digitales`). */
export const DigitalDeliveriesStore = signalStore(
  withState(initialState),
  withMethods((store, repository = inject(CAPABILITY_RESOURCE_REPOSITORY)) => ({
    async load(orderId: string): Promise<void> {
      const normalized = orderId.trim();
      if (!normalized) {
        patchState(store, { error: 'Indica el id de la orden.' });
        return;
      }
      patchState(store, { loading: true, error: null, orderId: normalized });
      try {
        const deliveries = await firstValueFrom(
          repository.list(`/pedidos/${encodeURIComponent(normalized)}/entregas-digitales`),
        );
        patchState(store, { deliveries, loading: false, error: null });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'No se pudieron cargar los accesos digitales.';
        patchState(store, { loading: false, deliveries: [], error: message });
      }
    },

    reset(): void {
      patchState(store, initialState);
    },
  })),
);
