import { inject, Injector, runInInjectionContext, type Provider, type Type } from '@angular/core';
import { defer, shareReplay, switchMap } from 'rxjs';
import {
  BUSINESS_REPOSITORY,
  type BusinessRepository,
} from '../../repositories/business.repository';
import {
  BUSINESS_CATALOG_REPOSITORY,
  type BusinessCatalogRepository,
} from '../../repositories/business-catalog.repository';

/** La infraestructura del negocio se descarga al abrir su primera operación. */
function lazyService<T>(loader: () => Promise<Type<T>>) {
  const injector = inject(Injector);
  return defer(async () => {
    const Service = await loader();
    return runInInjectionContext(injector, () => new Service());
  }).pipe(shareReplay({ bufferSize: 1, refCount: false }));
}

export function provideBusinessRepositories(): Provider[] {
  return [
    {
      provide: BUSINESS_REPOSITORY,
      useFactory: (): BusinessRepository => {
        const service = lazyService(() =>
          import('./business-context.service').then((module) => module.BusinessContextService),
        );
        return {
          loadAvailableBusinesses: () =>
            service.pipe(switchMap((service) => service.loadAvailableBusinesses())),
          loadCompanyBusinesses: (companyId) =>
            service.pipe(switchMap((service) => service.loadCompanyBusinesses(companyId))),
          loadManifest: (companyId, businessId) =>
            service.pipe(switchMap((service) => service.loadManifest(companyId, businessId))),
          selectBusiness: (refreshToken, businessId) =>
            service.pipe(switchMap((service) => service.selectBusiness(refreshToken, businessId))),
          createBusiness: (companyId, draft) =>
            service.pipe(switchMap((service) => service.createBusiness(companyId, draft))),
        };
      },
    },
    {
      provide: BUSINESS_CATALOG_REPOSITORY,
      useFactory: (): BusinessCatalogRepository => {
        const service = lazyService(() =>
          import('../business-catalog/business-catalog.service').then(
            (module) => module.BusinessCatalogService,
          ),
        );
        return {
          loadVerticals: () => service.pipe(switchMap((service) => service.loadVerticals())),
          loadPacks: (verticalId) =>
            service.pipe(switchMap((service) => service.loadPacks(verticalId))),
          loadPack: (code, version) =>
            service.pipe(switchMap((service) => service.loadPack(code, version))),
          createCompany: (draft) =>
            service.pipe(switchMap((service) => service.createCompany(draft))),
        };
      },
    },
  ];
}
