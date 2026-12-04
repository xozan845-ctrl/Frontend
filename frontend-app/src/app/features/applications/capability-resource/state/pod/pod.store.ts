import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import {
  STORAGE_REPOSITORY,
  type StorageRepository,
} from '@features/applications/storage/public-api';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import type { PodState } from './pod.state';

const initialState: PodState = {
  uploading: false,
  saving: false,
  error: null,
  success: null,
};

/** Prueba de entrega (POD): sube evidencia a storage y registra el receptor. */
export const PodStore = signalStore(
  withState(initialState),
  withMethods(
    (
      store,
      repository = inject(CAPABILITY_RESOURCE_REPOSITORY),
      storage: StorageRepository = inject(STORAGE_REPOSITORY),
    ) => {
      const upload = async (file: File): Promise<string> => {
        const request = await firstValueFrom(
          storage.requestUpload({
            name: file.name,
            contentType: file.type || 'application/octet-stream',
            sizeBytes: file.size,
            folder: 'pod',
            isPublic: false,
            description: 'Evidencia de prueba de entrega',
          }),
        );
        await firstValueFrom(storage.uploadToUrl(request.uploadUrl, request.headers, file));
        const object = await firstValueFrom(storage.confirm(request.objectId));
        return object.id;
      };

      return {
        async submit(
          shipmentId: string,
          receptor: string,
          notas: string,
          photo: File | null,
          signature: File | null,
        ): Promise<boolean> {
          if (!shipmentId.trim()) {
            patchState(store, { error: 'Indica el id del envío.' });
            return false;
          }
          if (!receptor.trim()) {
            patchState(store, { error: 'El receptor es obligatorio.' });
            return false;
          }
          if (!photo && !signature) {
            patchState(store, { error: 'Adjunta una foto o una firma como evidencia.' });
            return false;
          }

          patchState(store, { uploading: true, saving: false, error: null, success: null });
          try {
            const photoId = photo ? await upload(photo) : null;
            const signatureId = signature ? await upload(signature) : null;
            patchState(store, { uploading: false, saving: true });
            await firstValueFrom(
              repository.action(
                'POST',
                `/envios/${encodeURIComponent(shipmentId.trim())}/prueba-entrega`,
                {
                  receptor: receptor.trim(),
                  ...(notas.trim() ? { notas: notas.trim() } : {}),
                  ...(photoId ? { foto_objeto_id: photoId } : {}),
                  ...(signatureId ? { firma_objeto_id: signatureId } : {}),
                },
              ),
            );
            patchState(store, {
              saving: false,
              success: 'Prueba de entrega registrada.',
            });
            return true;
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'No se pudo registrar la entrega.';
            patchState(store, { uploading: false, saving: false, error: message });
            return false;
          }
        },

        reset(): void {
          patchState(store, initialState);
        },
      };
    },
  ),
);
