import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import {
  canEnterWorkspace,
  hasPermission,
  workspaceLanding,
  type Permission,
} from '@domains/session/public-api';
import { AuthStore } from '@domains/session/public-api';
import { CapabilitiesStore } from '@domains/capabilities/public-api';

/**
 * Guard de módulo: resuelve workspace, permiso y feature del manifiesto desde
 * el registro único. La autorización real sigue viviendo en el backend/RLS;
 * este guard evita navegación incoherente y oculta superficies de otro
 * workspace o de una capacidad que el tenant no tiene activa.
 */
export function moduleGuard(moduleId: string): CanActivateFn {
  return async (_route, state) => {
    const authStore = inject(AuthStore);
    const capabilities = inject(CapabilitiesStore);
    const router = inject(Router);

    if (!authStore.isAuthenticated() && authStore.refreshToken()) {
      await authStore.refreshTokenOnce();
    }

    const user = authStore.user();
    const { capabilityModuleById } =
      await import('@core/workspace/constants/capability-modules.constants');
    const module = capabilityModuleById(moduleId);

    // El manifiesto se carga antes de decidir para no dejar fuera una ruta
    // feature-gated en la primera navegación tras el login.
    await capabilities.ensureLoaded(user);

    const allowed =
      !!module &&
      canEnterWorkspace(user, module.workspace) &&
      (!module.permission || hasPermission(user, module.permission as Permission)) &&
      capabilities.canView(module);

    if (allowed) return true;

    if (!user) {
      return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    }

    return router.createUrlTree([workspaceLanding(user)]);
  };
}
