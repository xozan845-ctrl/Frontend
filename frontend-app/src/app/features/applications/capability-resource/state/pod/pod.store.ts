import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, firstValueFrom, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { AuthStore } from '@domains/session/public-api';
import {
  STORAGE_REPOSITORY,
  type StorageRepository,
} from '@features/applications/storage/public-api';
import { CAPABILITY_RESOURCE_REPOSITORY } from '../../repositories/capability-resource.repository';
import { adaptPodShipment, type PodState } from './pod.state';

const initialState: PodState = {
  loadingShipments: false,
  shipments: [],
  selectedShipmentId: null,
  uploading: false,
  saving: false,
  error: null,
  success: null,
  downloadingId: null,
  downloadUrl: null,
};

const ADMIN_ROLES = ['admin', 'super_admin', 'platform_admin'];

/** Prueba de entrega (POD): elige un envío, sube evidencia y registra el receptor. */
export const PodStore = signalStore(
  withState(initialState),
  withComputed((state) => ({
    selectedShipment: computed(() => {
      const id = state.selectedShipmentId();
      return id ? (state.shipments().find((shipment) => shipment.id === id) ?? null) : null;
    }),
    selectableShipments: computed(() =>
      state
        .shipments()
        .filter(
          (shipment) =>
            !shipment.podRegistered &&
            shipment.status !== 'entregada' &&
            shipment.status !== 'cancelada',
        ),
    ),
    registeredShipments: computed(() =>
      state.shipments().filter((shipment) => shipment.podRegistered),
    ),
  })),
  withMethods(
    (
      store,
      repository = inject(CAPABILITY_RESOURCE_REPOSITORY),
      storage: StorageRepository = inject(STORAGE_REPOSITORY),
      authStore = inject(AuthStore),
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

      const loadShipments = rxMethod<void>(
        pipe(
          tap(() => patchState(store, { loadingShipments: true, error: null })),
          switchMap(() => {
            const role = authStore.user()?.role ?? '';
            const endpoint = ADMIN_ROLES.includes(role)
              ? '/admin/envios'
              : '/empresarios/me/envios';
            return repository.list(endpoint).pipe(
              tap((rows) => {
                const shipments = rows
                  .map((row) => adaptPodShipment(row))
                  .filter(
                    (shipment): shipment is NonNullable<typeof shipment> => shipment !== null,
                  );
                const current = store.selectedShipmentId();
                const selectable = shipments.find(
                  (shipment) =>
                    shipment.id === current &&
                    !shipment.podRegistered &&
                    shipment.status !== 'entregada' &&
                    shipment.status !== 'cancelada',
                );
                patchState(store, {
                  shipments,
                  selectedShipmentId:
                    selectable?.id ??
                    shipments.find(
                      (shipment) =>
                        !shipment.podRegistered &&
                        shipment.status !== 'entregada' &&
                        shipment.status !== 'cancelada',
                    )?.id ??
                    null,
                  loadingShipments: false,
                  error: null,
                });
              }),
              catchError((error: Error) => {
                patchState(store, {
                  loadingShipments: false,
                  error: error.message || 'No se pudieron cargar los envíos.',
                });
                return EMPTY;
              }),
            );
          }),
        ),
      );

      return {
        loadShipments,

        selectShipment(shipmentId: string | null): void {
          patchState(store, { selectedShipmentId: shipmentId, error: null, success: null });
        },

        async submit(
          shipmentId: string,
          receptor: string,
          notas: string,
          photo: File | null,
          signature: File | null,
        ): Promise<boolean> {
          if (!shipmentId.trim()) {
            patchState(store, { error: 'Selecciona el envío.' });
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
            const response = await firstValueFrom(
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
            const raw =
              response && typeof response === 'object' && !Array.isArray(response)
                ? ((response as Record<string, unknown>)['data'] ?? response)
                : response;
            const updated =
              raw && typeof raw === 'object' && !Array.isArray(raw)
                ? adaptPodShipment(raw as Record<string, unknown>)
                : null;
            if (updated) {
              const shipments = store
                .shipments()
                .map((shipment) => (shipment.id === updated.id ? updated : shipment));
              const next = shipments.find(
                (shipment) =>
                  !shipment.podRegistered &&
                  shipment.status !== 'entregada' &&
                  shipment.status !== 'cancelada',
              );
              patchState(store, {
                shipments,
                selectedShipmentId: next?.id ?? null,
                saving: false,
                success: 'Prueba de entrega registrada.',
                error: null,
              });
            } else {
              patchState(store, {
                saving: false,
                success: 'Prueba de entrega registrada.',
              });
              loadShipments();
            }
            return true;
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'No se pudo registrar la entrega.';
            patchState(store, { uploading: false, saving: false, error: message });
            return false;
          }
        },

        async downloadEvidence(objectId: string): Promise<boolean> {
          patchState(store, { downloadingId: objectId, error: null, downloadUrl: null });
          try {
            const download = await firstValueFrom(storage.download(objectId));
            patchState(store, {
              downloadingId: null,
              downloadUrl: download.url,
            });
            return true;
          } catch (error) {
            const message =
              error instanceof Error ? error.message : 'No se pudo descargar la evidencia.';
            patchState(store, { downloadingId: null, error: message });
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
