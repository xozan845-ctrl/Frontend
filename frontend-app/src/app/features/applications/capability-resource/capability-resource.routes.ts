import type { Route, Routes } from '@angular/router';
import { moduleGuard } from '../auth/public-api';
import { CAPABILITY_RESOURCE_REPOSITORY } from './repositories/capability-resource.repository';
import { CapabilityResourceService } from './services/capability-resource/capability-resource.service';
import { CapabilityResourceStore } from './state/capability-resource/capability-resource.store';
import { ClinicalRecordsStore } from './state/clinical-records/clinical-records.store';
import { IntelligenceStore } from './state/intelligence/intelligence.store';
import { LoyaltyProgramStore } from './state/loyalty-program/loyalty-program.store';
import { LoyaltyRedemptionStore } from './state/loyalty-redemption/loyalty-redemption.store';
import { DigitalDeliveriesStore } from './state/digital-deliveries/digital-deliveries.store';
import { PodStore } from './state/pod/pod.store';
import { STORAGE_REPOSITORY, StorageService } from '@features/applications/storage/public-api';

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

/** Rutas lazy del canje de recompensas. */
export function loyaltyRedemptionRoutes(moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/loyalty-redemption/loyalty-redemption.component'),
      providers: [LoyaltyRedemptionStore],
    },
  ];
}

export function loyaltyRedemptionRoute(path: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) =>
        module.loyaltyRedemptionRoutes(moduleId),
      ),
  };
}

/** Rutas lazy de accesos digitales por orden. */
export function digitalDeliveriesRoutes(moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/digital-deliveries/digital-deliveries.component'),
      providers: [DigitalDeliveriesStore],
    },
  ];
}

export function digitalDeliveriesRoute(path: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) =>
        module.digitalDeliveriesRoutes(moduleId),
      ),
  };
}

/** Rutas lazy de prueba de entrega con evidencia en storage. */
export function podRoutes(moduleId: string): Routes {
  return [
    {
      path: '',
      canActivate: [moduleGuard(moduleId)],
      loadComponent: () => import('./pages/pod/pod.component'),
      providers: [
        PodStore,
        { provide: CAPABILITY_RESOURCE_REPOSITORY, useClass: CapabilityResourceService },
        { provide: STORAGE_REPOSITORY, useClass: StorageService },
      ],
    },
  ];
}

export function podRoute(path: string, moduleId: string): Route {
  return {
    path,
    loadChildren: () =>
      import('./capability-resource.routes').then((module) => module.podRoutes(moduleId)),
  };
}
