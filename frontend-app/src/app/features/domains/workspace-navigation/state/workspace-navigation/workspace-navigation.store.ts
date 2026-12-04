import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { workspaceModuleGroups } from '@core/workspace/constants/workspace-modules.constants';
import type {
  WorkspaceModuleGroup,
  WorkspaceScope,
} from '@core/workspace/models/workspace-module.model';
import {
  AuthStore,
  canEnterWorkspace,
  hasPermission,
  type Permission,
  type User,
  type Workspace,
} from '@domains/session/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';
import type { WorkspaceNavigationState } from './workspace-navigation.state';

const initialState: WorkspaceNavigationState = {
  logisticsBasePath: '/app/logistica',
};

function buildGroups(
  scope: WorkspaceScope,
  user: User | null,
  capabilities: InstanceType<typeof CapabilitiesStore>,
): WorkspaceModuleGroup[] {
  return workspaceModuleGroups(
    scope,
    (module) =>
      canEnterWorkspace(user, module.workspace as Workspace) &&
      (!module.permission || hasPermission(user, module.permission as Permission)) &&
      capabilities.canView(module),
  );
}

/**
 * Navegación derivada de la sesión y del manifiesto de capacidades.
 *
 * Vive en un store para que las shells solo pinten señales (R-ST-3). La
 * autorización real sigue en el backend; aquí solo se decide qué enlaces
 * tienen sentido para el tenant activo.
 */
export const WorkspaceNavigationStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withComputed((store) => {
    const auth = inject(AuthStore);
    const capabilities = inject(CapabilitiesStore);

    return {
      companyGroups: computed(() => buildGroups('company', auth.user(), capabilities)),
      storeGroups: computed(() => buildGroups('store', auth.user(), capabilities)),
      platformGroups: computed(() => buildGroups('platform', auth.user(), capabilities)),
      logisticsGroups: computed(() =>
        buildGroups('logistics', auth.user(), capabilities).map((group) => ({
          ...group,
          items: group.items.map((item) => ({
            ...item,
            link: `${store.logisticsBasePath()}/${item.path ?? ''}`.replace(/\/+$/, ''),
          })),
        })),
      ),
    };
  }),
  withMethods((store) => ({
    /** El contexto logístico puede montarse bajo empresa o tienda. */
    setLogisticsBasePath(path: string): void {
      const normalized = path.replace(/\/+$/, '') || '/app/logistica';
      if (normalized !== store.logisticsBasePath()) {
        patchState(store, { logisticsBasePath: normalized });
      }
    },
  })),
);
