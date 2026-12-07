/** API pública del dominio de catálogo administrable de empresa (`R-CX-6`). */
export type {
  CompanyCatalogFieldType,
  CompanyCatalogFilters,
  CompanyCatalogFormValue,
  CompanyCatalogKind,
  CompanyCatalogModalMode,
  CompanyCatalogMutationResult,
  CompanyCatalogRow,
  CompanyCatalogSort,
  CompanyCatalogStatus,
  CompanyCatalogStatusFilter,
  CompanyCatalogTab,
  CompanyProductKpis,
} from './models/company-catalog.model';
export type {
  CompanyCombo,
  CompanyComboComponent,
  CompanyComboComponentFormValue,
  CompanyComboFormValue,
  CompanyInventoryCostMethod,
  CompanyInventoryMovement,
  CompanyInventoryMovementFormValue,
  CompanyInventoryMovementLine,
  CompanyInventoryMovementType,
  CompanyInventoryMovementView,
  CompanyInventorySettings,
  CompanyInventorySettingsFormValue,
  CompanyProductImportResult,
  CompanyProductImportRow,
  CompanyPromotion,
  CompanyPromotionFormValue,
  CompanyPromotionType,
  CompanyPromotionView,
  CompanyScanResult,
} from './models/company-catalog-operations.model';
export type {
  CompanyService as CompanyServiceModel,
  CompanyServiceFilters,
  CompanyServiceStatus,
  CreateCompanyServiceData,
  UpdateCompanyServiceData,
} from './models/company-service.model';
export type {
  CompanyPriceItem,
  CompanyPriceItemFormValue,
  CompanyPriceItemView,
  CompanyPriceList,
  CompanyPriceListFormValue,
  CompanyScale,
  CompanyScaleFormValue,
  CompanyScaleView,
  CompanyTariff,
  CompanyTariffFormValue,
  CompanyTariffView,
} from './models/company-pricing.model';
export {
  validateCompanyPriceItem,
  validateCompanyPriceList,
  validateCompanyScale,
  validateCompanyTariff,
} from './models/company-pricing.model';
export type {
  CompanyCoupon,
  CompanyCouponFormValue,
  CompanyCouponType,
  CompanyCouponView,
} from './models/company-coupon.model';
export { validateCompanyCoupon } from './models/company-coupon.model';
export type {
  CompanyAttributeField,
  CompanyAttributeJsonSchema,
  CompanyAttributeSchema,
  CompanyAttributeSchemaFormValue,
  CompanyAttributeType,
  CompanyAttributeValues,
} from './models/company-attribute.model';
export {
  attributeFieldsFromSchema,
  attributeSchemaFromFields,
  validateCompanyAttributeSchema,
} from './models/company-attribute.model';
export type {
  CompanySerialStatus,
  CompanySerialUnit,
  CompanySerialUnitFormValue,
  CompanySerialUnitView,
} from './models/company-serial.model';
export { validateCompanySerialUnit } from './models/company-serial.model';
export type {
  CompanyLocation,
  CompanyLocationFormValue,
  CompanyLocationStock,
  CompanyLocationType,
  CompanyTransferFormValue,
} from './models/company-location.model';
export { validateCompanyLocation, validateCompanyTransfer } from './models/company-location.model';
export {
  centsToPriceInput,
  priceToCents,
} from './adapters/company-pricing/company-pricing.adapter';
export {
  COMPANY_CATALOG_SORT_LABELS,
  COMPANY_PRODUCT_CONTENT_UNITS,
  COMPANY_PRODUCT_PURCHASE_UNITS,
  COMPANY_PRODUCT_UNITS,
} from './constants/company-products.constants';
export { COMPANY_SERVICE_MAX_DURATION_MINUTES } from './constants/company-services.constants';
export {
  buildProductRow,
  buildServiceRow,
} from './adapters/company-catalog/company-catalog.adapter';
export { parseProductsCsv } from './models/company-product-import.parser';
export { CompanyProductsStore } from './state/company-products/company-products.store';
export { CompanyServicesStore } from './state/company-services/company-services.store';
export { CompanyCatalogOperationsStore } from './state/company-catalog-operations/company-catalog-operations.store';
export { CompanyPricingStore } from './state/company-pricing/company-pricing.store';
export { CompanyCouponStore } from './state/company-coupon/company-coupon.store';
export { CompanyAttributeStore } from './state/company-attribute/company-attribute.store';
export { CompanySerialStore } from './state/company-serial/company-serial.store';
export { CompanyImageStore, COMPANY_IMAGE_MAX } from './state/company-image/company-image.store';
export { CompanyLocationStore } from './state/company-location/company-location.store';
export { CompanyServiceApiService } from './services/company-service/company-service-api.service';
export { CompanyCatalogOperationsService } from './services/company-catalog-operations/company-catalog-operations.service';
export { CompanyPricingService } from './services/company-pricing/company-pricing.service';
export { CompanyCouponService } from './services/company-coupon/company-coupon.service';
export { CompanyAttributeService } from './services/company-attribute/company-attribute.service';
export { CompanySerialService } from './services/company-serial/company-serial.service';
export { CompanyImageService } from './services/company-image/company-image.service';
export { CompanyLocationService } from './services/company-location/company-location.service';
export {
  COMPANY_SERVICE_REPOSITORY,
  type CompanyServiceRepository,
} from './repositories/company-service.repository';
export {
  COMPANY_CATALOG_OPERATIONS_REPOSITORY,
  type CompanyCatalogOperationsRepository,
} from './repositories/company-catalog-operations.repository';
export {
  COMPANY_PRICING_REPOSITORY,
  type CompanyPricingRepository,
} from './repositories/company-pricing.repository';
export {
  COMPANY_COUPON_REPOSITORY,
  type CompanyCouponRepository,
} from './repositories/company-coupon.repository';
export {
  COMPANY_ATTRIBUTE_REPOSITORY,
  type CompanyAttributeRepository,
} from './repositories/company-attribute.repository';
export {
  COMPANY_SERIAL_REPOSITORY,
  type CompanySerialRepository,
} from './repositories/company-serial.repository';
export {
  COMPANY_IMAGE_REPOSITORY,
  type CompanyImageRepository,
} from './repositories/company-image.repository';
export {
  COMPANY_LOCATION_REPOSITORY,
  type CompanyLocationRepository,
} from './repositories/company-location.repository';
