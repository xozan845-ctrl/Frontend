import { inject, Injector } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import {
  canEnterWorkspace,
  hasPermission,
  workspaceLanding,
  type Permission,
} from '@domains/session/public-api';
import { AuthStore } from '@domains/session/public-api';
import { BusinessContextStore, canUseBusinessFeature } from '@domains/businesses/public-api';
import { environment } from '../../../../../../environments/environment';

/**
 * Guard de módulo: resuelve workspace y permiso desde el registro único.
 * La autorización real sigue viviendo en el backend/RLS; este guard evita
 * navegación incoherente y oculta superficies de otro workspace.
 */
export function moduleGuard(moduleId: string): CanActivateFn {
  return async (_route, state) => {
    const authStore = inject(AuthStore);
    const injector = inject(Injector);
    const router = inject(Router);

    if (!authStore.isAuthenticated() && authStore.refreshToken()) {
      await authStore.refreshTokenOnce();
    }

    const user = authStore.user();
    const { workspaceModuleById } =
      await import('@core/workspace/constants/workspace-modules.constants');
    const module = workspaceModuleById(moduleId);
    if (
      module?.context === 'business' &&
      user &&
      (environment.apiConfig.dataSource !== 'mock' || user.businessId)
    ) {
      const context = injector.get(BusinessContextStore);
      if (!(await context.ensureContext())) return router.createUrlTree(['/app/contexto']);
      const currentUser = authStore.user();
      const allowed =
        canEnterWorkspace(
          currentUser,
          module.workspace as Parameters<typeof canEnterWorkspace>[1],
        ) &&
        canUseBusinessFeature(
          context.manifest(),
          module.featureKey ?? '',
          module.capabilityCode ?? '',
          currentUser?.permissions ?? [],
          module.effectivePermission,
        );
      return allowed || router.createUrlTree(['/app/contexto']);
    }
    const allowed =
      !!module &&
      canEnterWorkspace(user, module.workspace) &&
      (!module.permission || hasPermission(user, module.permission as Permission));

    if (allowed) return true;

    if (!user) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }

    return router.createUrlTree([
      user.permissions !== undefined ? '/app/contexto' : workspaceLanding(user),
    ]);
  };
}
