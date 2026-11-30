import { computed, effect, inject, Injector } from '@angular/core';
import { signalStore, withComputed, withHooks } from '@ngrx/signals';
import { parseFormConfiguration } from '@shared/ui/schema-form/schema-form.adapter';
import {
  AuthStore,
  canEnterWorkspace,
  hasPermission,
  type Permission,
} from '@domains/session/public-api';
import { BusinessContextStore, canUseBusinessFeature } from '@domains/businesses/public-api';
import {
  WORKSPACE_MODULES,
  workspaceModuleGroups,
} from '@core/workspace/constants/workspace-modules.constants';
import type { WorkspaceModule } from '@core/workspace/models/workspace-module.model';
import { environment } from '../../../../../../environments/environment';

/** Proyección compartida entre menú y selector; ningún componente interpreta DTOs. */
export const WorkspaceNavigationStore = signalStore(
  { providedIn: 'root' },
  withComputed((_store, auth = inject(AuthStore), injector = inject(Injector)) => {
    const manifest = computed(() =>
      auth.user()?.businessId ? injector.get(BusinessContextStore).manifest() : null,
    );
    const configuration = computed(() => parseFormConfiguration(manifest()?.pack?.config));
    const visibleModules = computed(() => {
      const user = auth.user();
      return WORKSPACE_MODULES.filter((module) => {
        if (!canEnterWorkspace(user, module.workspace)) return false;
        if (
          module.context === 'business' &&
          user &&
          (environment.apiConfig.dataSource !== 'mock' || user.businessId)
        ) {
          return canUseBusinessFeature(
            injector.get(BusinessContextStore).manifest(),
            module.featureKey ?? '',
            module.capabilityCode ?? '',
            user.permissions ?? [],
            module.effectivePermission,
          );
        }
        return !module.permission || hasPermission(user, module.permission as Permission);
      });
    });
    const availableModules = computed(() =>
      visibleModules().filter((module) => module.status === 'ready'),
    );
    const contains = (module: WorkspaceModule) =>
      visibleModules().some((candidate) => candidate.id === module.id);
    return {
      visibleModules,
      availableModules,
      forms: computed(() =>
        configuration().forms.filter((form) =>
          availableModules().some((module) => module.featureKey === form.featureKey),
        ),
      ),
      schemaWarning: computed(
        () => configuration().status === 'invalid' || configuration().status === 'unsupported',
      ),
      unsupportedFeatures: computed(() => {
        const supported = new Set(
          WORKSPACE_MODULES.flatMap((module) => (module.featureKey ? [module.featureKey] : [])),
        );
        return manifest()?.features.filter((feature) => !supported.has(feature)) ?? [];
      }),
      entryRoute: computed(
        () =>
          availableModules().find((module) => !!module.featureKey)?.link ??
          availableModules()[0]?.link ??
          null,
      ),
      companyGroups: computed(() => workspaceModuleGroups('company', contains)),
      storeGroups: computed(() => workspaceModuleGroups('store', contains)),
    };
  }),
  withHooks({
    onInit(store) {
      let previous = '';
      effect(() => {
        const features = store.unsupportedFeatures();
        const signature = JSON.stringify([features, store.schemaWarning()]);
        if (signature === previous) return;
        previous = signature;
        if (features.length || store.schemaWarning())
          console.warn('business_configuration_unsupported', {
            features: features.filter((feature) => /^[a-z0-9_.-]{1,120}$/.test(feature)),
            schemaUnsupported: store.schemaWarning(),
          });
      });
    },
  }),
);
