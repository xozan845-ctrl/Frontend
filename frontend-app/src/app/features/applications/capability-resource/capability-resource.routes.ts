import type { Route, Routes } from '@angular/router';
import { moduleGuard } from '../auth/public-api';
import { CAPABILITY_RESOURCE_REPOSITORY } from './repositories/capability-resource.repository';
import { CapabilityResourceService } from './services/capability-resource/capability-resource.service';
import { CapabilityResourceStore } from './state/capability-resource/capability-resource.store';
import { ClinicalRecordsStore } from './state/clinical-records/clinical-records.store';
import { IntelligenceStore } from './state/intelligence/intelligence.store';
import { LoyaltyProgramStore } from './state/loyalty-program/loyalty-program.store';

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

export function clinicalRecordsRoutes(moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/clinical-records/clinical-records.component'),
      providers: [ClinicalRecordsStore],
    },
  ];
}

export function clinicalRecordsRoute(path: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) =>
        module.clinicalRecordsRoutes(moduleId),
      ),
  };
}

/** Rutas lazy del panel de inteligencia de mercado. */
export function intelligenceRoutes(moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/intelligence/intelligence.component'),
      providers: [IntelligenceStore],
    },
  ];
}

export function intelligenceRoute(path: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) => module.intelligenceRoutes(moduleId)),
  };
}

/** Rutas lazy del programa de fidelización. */
export function loyaltyProgramRoutes(moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/loyalty-program/loyalty-program.component'),
      providers: [LoyaltyProgramStore],
    },
  ];
}

export function loyaltyProgramRoute(path: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) =>
        module.loyaltyProgramRoutes(moduleId),
      ),
  };
}
