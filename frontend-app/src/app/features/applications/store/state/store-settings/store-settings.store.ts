import { inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { NotificationService } from '@core/services/notification/notification.service';
import { STORAGE_REPOSITORY } from '@domains/file-storage/public-api';
import {
  VENDOR_STORE_PROFILE_REPOSITORY,
  type StoreContentInput,
  type StoreDataInput,
  type StorePersonalizationInput,
} from '@domains/store-sales/public-api';
import type { StoreSettingsState } from './store-settings.state';

const initialState: StoreSettingsState = {
  profile: null,
  loading: false,
  saving: false,
  uploadingSeoImage: false,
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
      storageRepo = inject(STORAGE_REPOSITORY),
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

      async saveData(data: StoreDataInput): Promise<boolean> {
        const profile = store.profile();
        if (!profile) return false;
        patchState(store, { saving: true, error: null });
        try {
          const updated = await firstValueFrom(repo.updateData(profile.id, data));
          patchState(store, { profile: updated, saving: false, error: null });
          notificationService.showSuccess('Datos de la tienda actualizados.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudieron actualizar los datos de la tienda.');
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

      async savePersonalization(data: StorePersonalizationInput): Promise<boolean> {
        const profile = store.profile();
        if (!profile) return false;
        patchState(store, { saving: true, error: null });
        try {
          const updated = await firstValueFrom(repo.updatePersonalization(profile.id, data));
          patchState(store, { profile: updated, saving: false, error: null });
          notificationService.showSuccess('Personalización actualizada.');
          return true;
        } catch (error) {
          const message = describeError(error, 'No se pudo actualizar la personalización.');
          patchState(store, { saving: false, error: message });
          notificationService.showError(message);
          return false;
        }
      },

      async uploadSeoImage(file: File): Promise<string | null> {
        const profile = store.profile();
        if (!profile) return null;
        if (!file.type.startsWith('image/')) {
          const message = 'La imagen SEO debe ser un archivo de imagen.';
          patchState(store, { error: message });
          notificationService.showError(message);
          return null;
        }
        patchState(store, { uploadingSeoImage: true, error: null });
        try {
          const upload = await firstValueFrom(
            storageRepo.requestUpload({
              name: file.name,
              contentType: file.type,
              sizeBytes: file.size,
              folder: 'tiendas',
              isPublic: true,
              description: `Imagen SEO de ${profile.name}`,
            }),
          );
          await firstValueFrom(storageRepo.uploadToUrl(upload.uploadUrl, upload.headers, file));
          const object = await firstValueFrom(storageRepo.confirm(upload.objectId));
          patchState(store, { uploadingSeoImage: false, error: null });
          notificationService.showSuccess('Imagen SEO subida. Guarda la personalización.');
          return object.id;
        } catch (error) {
          const message = describeError(error, 'No se pudo subir la imagen SEO.');
          patchState(store, { uploadingSeoImage: false, error: message });
          notificationService.showError(message);
          return null;
        }
      },
    }),
  ),
);
