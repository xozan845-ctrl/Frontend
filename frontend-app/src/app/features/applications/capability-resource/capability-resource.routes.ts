import type { Route, Routes } from '@angular/router';
import { moduleGuard } from '../auth/public-api';
import { CAPABILITY_RESOURCE_REPOSITORY } from './repositories/capability-resource.repository';
import { CapabilityResourceService } from './services/capability-resource/capability-resource.service';
import { CapabilityResourceStore } from './state/capability-resource/capability-resource.store';

/**
 * Ruta declarativa para una pantalla de capacidad. El `configId` selecciona la
 * entrada de `CAPABILITY_RESOURCES`; el `moduleId` aplica workspace + permiso +
 * feature del manifiesto.
 */
export function capabilityResourceRoutes(configId: string, moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/capability-resource/capability-resource.component'),
      providers: [
        CapabilityResourceStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useClass: CapabilityResourceService },
      ],
      data: { configId },
    },
  ];
}

/** Variante de una sola ruta para composiciones que no usan `loadChildren`. */
export function capabilityResourceRoute(path: string, configId: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) =>
        module.capabilityResourceRoutes(configId, moduleId),
      ),
  };
}
