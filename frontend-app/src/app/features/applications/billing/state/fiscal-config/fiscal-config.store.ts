import { computed, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { certificationLabel, type FiscalConfigInput } from '../../models/fiscal-config.model';
import { FISCAL_CONFIG_REPOSITORY } from '../../repositories/fiscal-config.repository';
import type { FiscalConfigState } from './fiscal-config.state';

const initialState: FiscalConfigState = {
  config: null,
  loading: false,
  saving: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/** Configuración fiscal y facturación electrónica (ADR-23/9). */
export const FiscalConfigStore = signalStore(
  withState(initialState),
  withComputed((store) => ({
    certification: computed(() => {
      const config = store.config();
      return config ? certificationLabel(config.certificationStatus) : '—';
    }),
    issuesFiscalReceipt: computed(() => store.config()?.issuesFiscalReceipt === true),
  })),
  withMethods(
    (
      store,
      repo = inject(FISCAL_CONFIG_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        try {
          const config = await firstValueFrom(repo.get());
          patchState(store, { config, loading: false, error: null });
        } catch (error) {
          const message = describeError(error, 'No se pudo cargar la configuración fiscal.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
        }
      },

      async save(input: FiscalConfigInput): Promise<boolean> {
        patchState(store, { saving: true, error: null });
        try {
          const config = await firstValueFrom(repo.save(input));
          patchState(store, { config, saving: false, error: null });
          notificationService.showSuccess('Configuración fiscal guardada.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudo guardar la configuración fiscal.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return false;
        }
      },
    }),
  ),
);
