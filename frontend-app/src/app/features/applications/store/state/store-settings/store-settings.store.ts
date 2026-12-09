import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import {
  VENDOR_STORE_PROFILE_REPOSITORY,
  type StoreContentInput,
} from '@domains/store-sales/public-api';
import type { StoreSettingsState } from './store-settings.state';

const initialState: StoreSettingsState = {
  profile: null,
  loading: false,
  saving: false,
  error: null,
};

function describeError(error: unknown, fallback: string): string {
  return (error as Error)?.message || fallback;
}

/** Ajustes de la tienda del vendedor (ADR-27/7). */
export const StoreSettingsStore = signalStore(
  withState(initialState),
  withMethods(
    (
      store,
      repo = inject(VENDOR_STORE_PROFILE_REPOSITORY),
      notificationService = inject(NotificationService),
    ) => ({
      async load(): Promise<void> {
        patchState(store, { loading: true, error: null });
        try {
          const profile = await firstValueFrom(repo.getProfile());
          patchState(store, { profile, loading: false, error: null });
        } catch (error) {
          const message = describeError(error, 'No se pudo cargar la tienda.');
          patchState(store, { loading: false, error: message });
          notificationService.showError(message);
        }
      },

      async saveSlug(slug: string): Promise<boolean> {
        const profile = store.profile();
        if (!profile) return false;
        patchState(store, { saving: true, error: null });
        try {
          const updated = await firstValueFrom(repo.updateSlug(profile.id, slug.trim()));
          patchState(store, { profile: updated, saving: false, error: null });
          notificationService.showSuccess('Slug actualizado.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar el slug.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return false;
        }
      },

      async saveContent(content: StoreContentInput): Promise<boolean> {
        const profile = store.profile();
        if (!profile) return false;
        patchState(store, { saving: true, error: null });
        try {
          const updated = await firstValueFrom(repo.updateContent(profile.id, content));
          patchState(store, { profile: updated, saving: false, error: null });
          notificationService.showSuccess('Contenido actualizado.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar el contenido.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return false;
        }
      },
    }),
  ),
);
