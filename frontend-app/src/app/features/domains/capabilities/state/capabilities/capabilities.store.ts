import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import {
  moduleFeatureList,
  type CapabilityModule,
} from '@core/workspace/models/capability-module.model';
import type { User } from '@domains/session/public-api';
import { CAPABILITY_MANIFEST_REPOSITORY } from '../../repositories/capability-manifest.repository';
import type { CapabilitiesState } from './capabilities.state';

const initialState: CapabilitiesState = {
  manifest: null,
  loading: false,
  error: null,
  loadedKey: null,
};

function manifestKey(companyId: string, businessId?: string): string {
  return `${companyId}::${businessId ?? ''}`;
}

/**
 * Manifiesto efectivo de capacidades/features del tenant activo.
 *
 * Es la única fuente para decidir qué módulos existen para una empresa. Los
 * permisos siguen siendo un segundo filtro de UX; la autorización real vive en
 * el backend y RLS.
 */
export const CapabilitiesStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed(({ manifest }) => ({
    /** Features activas listas para `canView`. */
    featureSet: computed(() => new Set(manifest()?.features ?? [])),
    /** Capacidades activas por código. */
    capabilitySet: computed(
      () =>
        new Set(
          (manifest()?.capabilities ?? [])
            .filter((capability) => capability.active)
            .map((capability) => capability.code),
        ),
    ),
    verticalId: computed(() => manifest()?.verticalId ?? null),
    pack: computed(() => manifest()?.pack ?? null),
    region: computed(() => manifest()?.region ?? null),
    ready: computed(() => manifest() !== null),
  })),
  withMethods((store, repository = inject(CAPABILITY_MANIFEST_REPOSITORY)) => {
    const inFlight = new Map<string, Promise<boolean>>();

    const loadFor = (companyId: string, businessId?: string, force = false): Promise<boolean> => {
      const key = manifestKey(companyId, businessId);
      if (!force && store.loadedKey() === key) return Promise.resolve(true);
      const pending = inFlight.get(key);
      if (pending) return pending;

      patchState(store, { loading: true, error: null });

      const request = firstValueFrom(repository.get(companyId, businessId))
        .then((manifest) => {
          if (!manifest) {
            patchState(store, {
              manifest: null,
              loading: false,
              loadedKey: null,
              error: 'El backend no devolvió un manifiesto para este negocio.',
            });
            return false;
          }
          patchState(store, {
            manifest,
            loading: false,
            loadedKey: key,
            error: null,
          });
          return true;
        })
        .catch((error: Error) => {
          patchState(store, {
            manifest: null,
            loading: false,
            loadedKey: null,
            error: error.message || 'No se pudo cargar el manifiesto del negocio.',
          });
          return false;
        })
        .finally(() => {
          inFlight.delete(key);
        });

      inFlight.set(key, request);
      return request;
    };

    return {
      /**
       * Carga el manifiesto del tenant/negocio de la sesión. Sin empresa
       * (plataforma) no hay nada que cargar y se considera listo.
       */
      ensureLoaded(user: User | null | undefined): Promise<boolean> {
        const companyId = user?.tenantId;
        if (!companyId) return Promise.resolve(true);
        return loadFor(companyId, user?.negocioId);
      },

      /** Fuerza una recarga (cambio de pack/capacidades, negocio activo, etc.). */
      reload(): Promise<boolean> {
        const manifest = store.manifest();
        if (!manifest) return Promise.resolve(false);
        return loadFor(manifest.companyId, manifest.businessId, true);
      },

      /** Limpia el manifiesto al cerrar sesión o cambiar de tenant. */
      reset(): void {
        inFlight.clear();
        patchState(store, initialState);
      },

      hasFeature(code: string): boolean {
        return store.featureSet().has(code);
      },

      hasAnyFeature(codes: readonly string[]): boolean {
        if (codes.length === 0) return true;
        const features = store.featureSet();
        return codes.some((code) => features.has(code));
      },

      hasAllFeatures(codes: readonly string[]): boolean {
        const features = store.featureSet();
        return codes.every((code) => features.has(code));
      },

      hasCapability(code: string): boolean {
        return store.capabilitySet().has(code);
      },

      /**
       * Visibilidad de un módulo del workspace. Los módulos sin `features` son
       * baseline (dashboard, configuración); los demás exigen manifiesto.
       */
      canView(module: CapabilityModule): boolean {
        const required = moduleFeatureList(module);
        if (required.length === 0) return true;
        if (!store.ready()) return false;
        const features = store.featureSet();
        return module.featureMode === 'all'
          ? required.every((code) => features.has(code))
          : required.some((code) => features.has(code));
      },
    };
  }),
);
