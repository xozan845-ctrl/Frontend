import { Routes } from '@angular/router';
import {
  CATALOG_PRODUCT_REPOSITORY,
  CatalogProductService,
} from '../../../domains/catalog/public-api';
import {
  COMPANY_ATTRIBUTE_REPOSITORY,
  COMPANY_CATALOG_OPERATIONS_REPOSITORY,
  COMPANY_COUPON_REPOSITORY,
  COMPANY_IMAGE_REPOSITORY,
  COMPANY_LOCATION_REPOSITORY,
  COMPANY_PRICING_REPOSITORY,
  COMPANY_SERIAL_REPOSITORY,
  COMPANY_SERVICE_REPOSITORY,
  CompanyAttributeService,
  CompanyAttributeStore,
  CompanyCatalogOperationsService,
  CompanyCatalogOperationsStore,
  CompanyCouponService,
  CompanyCouponStore,
  CompanyImageService,
  CompanyImageStore,
  CompanyLocationService,
  CompanyLocationStore,
  CompanyPricingService,
  CompanyPricingStore,
  CompanyProductsStore,
  CompanySerialService,
  CompanySerialStore,
  CompanyServiceApiService,
  CompanyServicesStore,
} from '../../../domains/company-catalog/public-api';
import { STORAGE_REPOSITORY, StorageService } from '../../../domains/file-storage/public-api';

/**
 * Rutas del módulo compartido de catálogo. La composición vive aquí; el
 * dominio, los stores y los adaptadores viven en
 * `features/domains/company-catalog` y `features/domains/catalog` (ADR-76).
 */
export const CATALOG_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/company-products/company-products.component'),
    providers: [
      CompanyProductsStore,
      CompanyServicesStore,
      CompanyCatalogOperationsStore,
      CompanyPricingStore,
      CompanyCouponStore,
      CompanyAttributeStore,
      CompanySerialStore,
      CompanyImageStore,
      CompanyLocationStore,
      { provide: CATALOG_PRODUCT_REPOSITORY, useClass: CatalogProductService },
      { provide: COMPANY_SERVICE_REPOSITORY, useClass: CompanyServiceApiService },
      {
        provide: COMPANY_CATALOG_OPERATIONS_REPOSITORY,
        useClass: CompanyCatalogOperationsService,
      },
      { provide: COMPANY_PRICING_REPOSITORY, useClass: CompanyPricingService },
      { provide: COMPANY_COUPON_REPOSITORY, useClass: CompanyCouponService },
      { provide: COMPANY_ATTRIBUTE_REPOSITORY, useClass: CompanyAttributeService },
      { provide: COMPANY_SERIAL_REPOSITORY, useClass: CompanySerialService },
      { provide: COMPANY_IMAGE_REPOSITORY, useClass: CompanyImageService },
      { provide: STORAGE_REPOSITORY, useClass: StorageService },
      { provide: COMPANY_LOCATION_REPOSITORY, useClass: CompanyLocationService },
    ],
  },
];
