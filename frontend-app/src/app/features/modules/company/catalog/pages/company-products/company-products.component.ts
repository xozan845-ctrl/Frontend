import { Component, effect, inject, signal } from '@angular/core';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { FocusTrapDirective } from '@shared/directives/focus-trap.directive';
import { AppCurrencyPipe } from '@shared/pipes/app-currency.pipe';
import { AppDatePipe } from '@shared/pipes/app-date.pipe';
import type { CatalogProduct } from '@domains/catalog/public-api';
import { CompanyCatalogTableComponent } from '../../components/company-catalog-table/company-catalog-table.component';
import CompanyCatalogDeleteDialogsComponent from '../../components/company-catalog-delete-dialogs/company-catalog-delete-dialogs.component';
import CompanyCatalogCombosSectionComponent from '../../components/company-catalog-combos-section/company-catalog-combos-section.component';
import { CompanyComboModalComponent } from '../../components/company-combo-modal/company-combo-modal.component';
import { CompanyImportProductsModalComponent } from '../../components/company-import-products-modal/company-import-products-modal.component';
import { CompanyInventoryMovementModalComponent } from '../../components/company-inventory-movement-modal/company-inventory-movement-modal.component';
import { CompanyInventorySettingsModalComponent } from '../../components/company-inventory-settings-modal/company-inventory-settings-modal.component';
import { CompanyProductModalComponent } from '../../components/company-product-modal/company-product-modal.component';
import CompanyAttributesSectionComponent from '../../components/company-attributes-section/company-attributes-section.component';
import { CompanyAttributeSchemaModalComponent } from '../../components/company-attribute-schema-modal/company-attribute-schema-modal.component';
import CompanySerialSectionComponent from '../../components/company-serial-section/company-serial-section.component';
import { CompanySerialModalComponent } from '../../components/company-serial-modal/company-serial-modal.component';
import CompanyImagesSectionComponent from '../../components/company-images-section/company-images-section.component';
import CompanyLocationsSectionComponent from '../../components/company-locations-section/company-locations-section.component';
import { CompanyLocationModalComponent } from '../../components/company-location-modal/company-location-modal.component';
import CompanyCouponsSectionComponent from '../../components/company-coupons-section/company-coupons-section.component';
import { CompanyCouponModalComponent } from '../../components/company-coupon-modal/company-coupon-modal.component';
import CompanyPriceListsSectionComponent from '../../components/company-price-lists-section/company-price-lists-section.component';
import { CompanyPriceListModalComponent } from '../../components/company-price-list-modal/company-price-list-modal.component';
import { CompanyPriceModalComponent } from '../../components/company-price-modal/company-price-modal.component';
import CompanyProductPricingSectionComponent from '../../components/company-product-pricing-section/company-product-pricing-section.component';
import { CompanyScaleModalComponent } from '../../components/company-scale-modal/company-scale-modal.component';
import { CompanyTariffModalComponent } from '../../components/company-tariff-modal/company-tariff-modal.component';
import { CompanyPromotionModalComponent } from '../../components/company-promotion-modal/company-promotion-modal.component';
import { CompanyScanModalComponent } from '../../components/company-scan-modal/company-scan-modal.component';
import {
  buildProductRow,
  buildServiceRow,
  COMPANY_CATALOG_SORT_LABELS,
  CompanyCatalogOperationsStore,
  CompanyAttributeStore,
  CompanyCouponStore,
  CompanyImageStore,
  CompanyLocationStore,
  CompanyPricingStore,
  CompanyProductsStore,
  CompanySerialStore,
  CompanyServicesStore,
  type CompanyAttributeSchemaFormValue,
  type CompanyCatalogFormValue,
  type CompanyCatalogModalMode,
  type CompanyCatalogRow,
  type CompanyCatalogSort,
  type CompanyCatalogStatusFilter,
  type CompanyCatalogTab,
  type CompanyCombo,
  type CompanyComboFormValue,
  type CompanyCoupon,
  type CompanyCouponFormValue,
  type CompanyInventoryMovementFormValue,
  type CompanyInventoryMovementType,
  type CompanyInventorySettingsFormValue,
  type CompanyLocation,
  type CompanyLocationFormValue,
  type CompanyPriceItem,
  type CompanyPriceItemFormValue,
  type CompanyPriceList,
  type CompanyPriceListFormValue,
  type CompanyProductImportRow,
  type CompanyPromotion,
  type CompanyPromotionFormValue,
  type CompanyScale,
  type CompanyScaleFormValue,
  type CompanyScanResult,
  type CompanySerialUnit,
  type CompanySerialUnitFormValue,
  type CompanyTransferFormValue,
  type CompanyTariff,
  type CompanyTariffFormValue,
} from '@domains/company-catalog/public-api';

/**
 * Catálogo administrable de la empresa (ADR-55): KPIs, pestañas de productos,
 * servicios y materia prima, filtros, tabla y modal de alta/edición. La página
 * solo orquesta los stores; toda la derivación vive en `withComputed`.
 */
@Component({
  selector: 'app-company-products',
  standalone: true,
  imports: [
    CompanyCatalogTableComponent,
    CompanyCatalogDeleteDialogsComponent,
    CompanyCatalogCombosSectionComponent,
    CompanyProductModalComponent,
    CompanyAttributesSectionComponent,
    CompanyAttributeSchemaModalComponent,
    CompanySerialSectionComponent,
    CompanySerialModalComponent,
    CompanyImagesSectionComponent,
    CompanyLocationsSectionComponent,
    CompanyLocationModalComponent,
    CompanyCouponsSectionComponent,
    CompanyCouponModalComponent,
    CompanyPriceListsSectionComponent,
    CompanyPriceListModalComponent,
    CompanyPriceModalComponent,
    CompanyProductPricingSectionComponent,
    CompanyTariffModalComponent,
    CompanyScaleModalComponent,
    CompanyComboModalComponent,
    CompanyImportProductsModalComponent,
    CompanyInventoryMovementModalComponent,
    CompanyInventorySettingsModalComponent,
    CompanyPromotionModalComponent,
    CompanyScanModalComponent,
    AppCurrencyPipe,
    AppDatePipe,
    FocusTrapDirective,
  ],
  templateUrl: './company-products.component.html',
  styleUrl: './company-products.component.css',
})
export default class CompanyProductsComponent {
  readonly products = inject(CompanyProductsStore);
  readonly services = inject(CompanyServicesStore);
  readonly operations = inject(CompanyCatalogOperationsStore);
  readonly pricing = inject(CompanyPricingStore);
  readonly coupons = inject(CompanyCouponStore);
  readonly attributes = inject(CompanyAttributeStore);
  readonly serials = inject(CompanySerialStore);
  readonly images = inject(CompanyImageStore);
  readonly locations = inject(CompanyLocationStore);
  private readonly seoService = injectSeoPage(
    'Productos y servicios — Empresa',
    'Administra tu catálogo, precios, costos y stock.',
  );

  readonly activeTab = signal<CompanyCatalogTab>('productos');
  readonly modalOpen = signal(false);
  readonly modalMode = signal<CompanyCatalogModalMode>('create');
  readonly modalType = signal<'producto' | 'servicio'>('producto');
  readonly editingRow = signal<CompanyCatalogRow | null>(null);
  readonly modalError = signal<string | null>(null);
  readonly serviceToDelete = signal<CompanyCatalogRow | null>(null);

  readonly settingsOpen = signal(false);
  readonly importOpen = signal(false);
  readonly scanOpen = signal(false);

  readonly comboOpen = signal(false);
  readonly comboMode = signal<'create' | 'edit'>('create');
  readonly editingCombo = signal<CompanyCombo | null>(null);
  readonly comboError = signal<string | null>(null);
  readonly comboToDelete = signal<CompanyCombo | null>(null);

  readonly promotionOpen = signal(false);
  readonly promotionMode = signal<'create' | 'edit'>('create');
  readonly editingPromotion = signal<CompanyPromotion | null>(null);
  readonly promotionError = signal<string | null>(null);
  readonly promotionToDelete = signal<CompanyPromotion | null>(null);

  readonly movementOpen = signal(false);
  readonly movementInitialType = signal<CompanyInventoryMovementType>('entrada');

  readonly priceListOpen = signal(false);
  readonly priceListMode = signal<'create' | 'edit'>('create');
  readonly editingPriceList = signal<CompanyPriceList | null>(null);

  readonly priceOpen = signal(false);
  readonly priceMode = signal<'create' | 'edit'>('create');
  readonly editingPrice = signal<CompanyPriceItem | null>(null);

  readonly tariffOpen = signal(false);
  readonly tariffMode = signal<'create' | 'edit'>('create');
  readonly editingTariff = signal<CompanyTariff | null>(null);

  readonly scaleOpen = signal(false);
  readonly scaleMode = signal<'create' | 'edit'>('create');
  readonly editingScale = signal<CompanyScale | null>(null);

  readonly couponOpen = signal(false);
  readonly couponMode = signal<'create' | 'edit'>('create');
  readonly editingCoupon = signal<CompanyCoupon | null>(null);

  readonly attributeSchemaOpen = signal(false);

  readonly serialOpen = signal(false);
  readonly serialMode = signal<'create' | 'edit'>('create');
  readonly editingSerial = signal<CompanySerialUnit | null>(null);

  readonly locationOpen = signal(false);
  readonly locationMode = signal<'create' | 'edit'>('create');
  readonly editingLocation = signal<CompanyLocation | null>(null);

  readonly statusFilters: readonly {
    value: CompanyCatalogStatusFilter;
    label: string;
    icon: string;
  }[] = [
    { value: 'todos', label: 'Todos', icon: 'fa-solid fa-list' },
    { value: 'activos', label: 'Activos', icon: 'fa-solid fa-circle-check' },
    { value: 'inactivos', label: 'Inactivos', icon: 'fa-solid fa-circle-minus' },
    { value: 'stock-bajo', label: 'Stock bajo', icon: 'fa-solid fa-triangle-exclamation' },
  ];

  readonly sortOptions = Object.entries(COMPANY_CATALOG_SORT_LABELS).map(([value, label]) => ({
    value: value as CompanyCatalogSort,
    label,
  }));

  private readonly loadProducts = this.products.load();
  private readonly loadServices = this.services.load();
  private readonly loadCombos = this.operations.loadCombos();
  private readonly loadPromotions = this.operations.loadPromotions();
  private readonly loadMovements = this.operations.loadMovements();
  private readonly loadPriceLists = this.pricing.loadLists();
  private readonly loadCoupons = this.coupons.load();
  private readonly loadAttributeSchemas = this.attributes.loadSchemas();
  private readonly loadLocations = this.locations.load();

  /** Cierra el modal cuando el API confirma la creación/edición del producto. */
  private readonly closeOnProductSaved = effect(() => {
    if (this.products.lastSaved()) {
      this.products.acknowledgeSaved();
      this.closeModal();
    }
  });

  /** Cierra el modal cuando el API confirma el servicio. */
  private readonly closeOnServiceSaved = effect(() => {
    if (this.services.lastSaved()) {
      this.services.acknowledgeSaved();
      this.closeModal();
    }
  });

  /** Cierra el diálogo de baja solo cuando el backend confirmó la eliminación. */
  private readonly closeOnServiceRemoved = effect(() => {
    if (this.services.lastRemovedId()) {
      this.services.acknowledgeRemoved();
      this.serviceToDelete.set(null);
    }
  });

  private readonly closeOnSettingsSaved = effect(() => {
    if (this.operations.settingsSaved()) {
      this.operations.acknowledgeSettingsSaved();
      this.settingsOpen.set(false);
    }
  });

  private readonly closeOnComboSaved = effect(() => {
    if (this.operations.lastComboSaved()) {
      this.operations.acknowledgeComboSaved();
      this.comboOpen.set(false);
      this.editingCombo.set(null);
    }
  });

  private readonly closeOnComboRemoved = effect(() => {
    if (this.operations.lastComboRemovedId()) {
      this.operations.acknowledgeComboRemoved();
      this.comboToDelete.set(null);
    }
  });

  private readonly closeOnPromotionSaved = effect(() => {
    if (this.operations.lastPromotionSaved()) {
      this.operations.acknowledgePromotionSaved();
      this.promotionOpen.set(false);
      this.editingPromotion.set(null);
    }
  });

  private readonly closeOnPromotionRemoved = effect(() => {
    if (this.operations.lastPromotionRemovedId()) {
      this.operations.acknowledgePromotionRemoved();
      this.promotionToDelete.set(null);
    }
  });

  private readonly closeOnMovementSaved = effect(() => {
    if (this.operations.lastMovementSaved()) {
      this.operations.acknowledgeMovementSaved();
      this.movementOpen.set(false);
      this.products.load();
    }
  });

  /** Tras importar, refresca el catálogo para no mostrar una lista obsoleta. */
  private readonly reloadProductsOnImport = effect(() => {
    const result = this.operations.importResult();
    if (result && result.imported > 0) this.products.load();
  });

  private readonly closeOnPriceListSaved = effect(() => {
    if (this.pricing.lastListSaved()) {
      this.pricing.acknowledgeLastListSaved();
      this.priceListOpen.set(false);
      this.editingPriceList.set(null);
    }
  });

  private readonly closeOnPriceSaved = effect(() => {
    if (this.pricing.lastPriceSaved()) {
      this.pricing.acknowledgeLastPriceSaved();
      this.priceOpen.set(false);
      this.editingPrice.set(null);
    }
  });

  private readonly acknowledgePriceRemoved = effect(() => {
    if (this.pricing.lastPriceRemovedId()) this.pricing.acknowledgePriceRemoved();
  });

  private readonly closeOnTariffSaved = effect(() => {
    if (this.pricing.lastTariffSaved()) {
      this.pricing.acknowledgeLastTariffSaved();
      this.tariffOpen.set(false);
      this.editingTariff.set(null);
    }
  });

  private readonly acknowledgeTariffRemoved = effect(() => {
    if (this.pricing.lastTariffRemovedId()) this.pricing.acknowledgeTariffRemoved();
  });

  private readonly closeOnScaleSaved = effect(() => {
    if (this.pricing.lastScaleSaved()) {
      this.pricing.acknowledgeLastScaleSaved();
      this.scaleOpen.set(false);
      this.editingScale.set(null);
    }
  });

  private readonly acknowledgeScaleRemoved = effect(() => {
    if (this.pricing.lastScaleRemovedId()) this.pricing.acknowledgeScaleRemoved();
  });

  private readonly closeOnCouponSaved = effect(() => {
    if (this.coupons.lastSaved()) {
      this.coupons.acknowledgeSaved();
      this.couponOpen.set(false);
      this.editingCoupon.set(null);
    }
  });

  private readonly acknowledgeCouponRemoved = effect(() => {
    if (this.coupons.lastRemovedId()) this.coupons.acknowledgeRemoved();
  });

  private readonly closeOnAttributeSchemaSaved = effect(() => {
    if (this.attributes.lastSchemaSaved()) {
      this.attributes.acknowledgeSchemaSaved();
      this.attributeSchemaOpen.set(false);
    }
  });

  private readonly closeOnSerialSaved = effect(() => {
    if (this.serials.lastSaved()) {
      this.serials.acknowledgeSaved();
      this.serialOpen.set(false);
      this.editingSerial.set(null);
    }
  });

  private readonly closeOnLocationSaved = effect(() => {
    if (this.locations.lastLocationSaved()) {
      this.locations.acknowledgeLocationSaved();
      this.locationOpen.set(false);
      this.editingLocation.set(null);
    }
  });

  private readonly reloadStockOnTransfer = effect(() => {
    if (!this.locations.transferSaved()) return;
    const locationId = this.locations.selectedLocationId();
    if (locationId) this.locations.loadStock(locationId);
  });

  openNewPriceList(): void {
    this.editingPriceList.set(null);
    this.priceListMode.set('create');
    this.priceListOpen.set(true);
  }

  openEditPriceList(list: CompanyPriceList): void {
    this.editingPriceList.set(list);
    this.priceListMode.set('edit');
    this.priceListOpen.set(true);
  }

  onPriceListSubmit(form: CompanyPriceListFormValue): void {
    const editing = this.editingPriceList();
    if (editing) {
      this.pricing.updateList({ id: editing.id, form });
      return;
    }
    this.pricing.createList(form);
  }

  selectPriceList(list: CompanyPriceList): void {
    this.pricing.selectList(list.id);
    this.pricing.loadPrices(list.id);
  }

  openNewPrice(): void {
    this.editingPrice.set(null);
    this.priceMode.set('create');
    this.priceOpen.set(true);
  }

  openEditPrice(price: CompanyPriceItem): void {
    this.editingPrice.set(price);
    this.priceMode.set('edit');
    this.priceOpen.set(true);
  }

  onPriceSubmit(form: CompanyPriceItemFormValue): void {
    const editing = this.editingPrice();
    if (editing) {
      this.pricing.updatePrice({ id: editing.id, form });
      return;
    }
    this.pricing.createPrice(form);
  }

  deletePrice(price: CompanyPriceItem): void {
    this.pricing.deletePrice(price.id);
  }

  selectPricingItem(itemId: string): void {
    this.pricing.selectItem(itemId);
    if (!itemId) return;
    this.pricing.loadTariffs(itemId);
    this.pricing.loadScales(itemId);
  }

  openNewTariff(): void {
    this.editingTariff.set(null);
    this.tariffMode.set('create');
    this.tariffOpen.set(true);
  }

  openEditTariff(tariff: CompanyTariff): void {
    this.editingTariff.set(tariff);
    this.tariffMode.set('edit');
    this.tariffOpen.set(true);
  }

  onTariffSubmit(form: CompanyTariffFormValue): void {
    const editing = this.editingTariff();
    if (editing) {
      this.pricing.updateTariff({ id: editing.id, form });
      return;
    }
    this.pricing.createTariff(form);
  }

  deleteTariff(tariff: CompanyTariff): void {
    this.pricing.deleteTariff(tariff.id);
  }

  openNewScale(): void {
    this.editingScale.set(null);
    this.scaleMode.set('create');
    this.scaleOpen.set(true);
  }

  openEditScale(scale: CompanyScale): void {
    this.editingScale.set(scale);
    this.scaleMode.set('edit');
    this.scaleOpen.set(true);
  }

  onScaleSubmit(form: CompanyScaleFormValue): void {
    const editing = this.editingScale();
    if (editing) {
      this.pricing.updateScale({ id: editing.id, form });
      return;
    }
    this.pricing.createScale(form);
  }

  deleteScale(scale: CompanyScale): void {
    this.pricing.deleteScale(scale.id);
  }

  openNewCoupon(): void {
    this.editingCoupon.set(null);
    this.couponMode.set('create');
    this.couponOpen.set(true);
  }

  openEditCoupon(coupon: CompanyCoupon): void {
    this.editingCoupon.set(coupon);
    this.couponMode.set('edit');
    this.couponOpen.set(true);
  }

  onCouponSubmit(form: CompanyCouponFormValue): void {
    const editing = this.editingCoupon();
    if (editing) {
      this.coupons.update({ id: editing.id, form });
      return;
    }
    this.coupons.create(form);
  }

  deleteCoupon(coupon: CompanyCoupon): void {
    this.coupons.remove(coupon.id);
  }

  openAttributeSchema(): void {
    this.attributeSchemaOpen.set(true);
  }

  onAttributeSchemaSubmit(form: CompanyAttributeSchemaFormValue): void {
    this.attributes.saveSchema(form);
  }

  selectAttributeProduct(productId: string): void {
    const product = this.products.products().find((item: CatalogProduct) => item.id === productId);
    if (product) this.attributes.selectProduct(product);
  }

  onAttributeValueChange(change: { key: string; value: string | number | boolean }): void {
    this.attributes.setValue(change.key, change.value);
  }

  saveAttributes(): void {
    this.attributes.saveValues();
  }

  selectSerialProduct(productId: string): void {
    const product = this.products.products().find((item: CatalogProduct) => item.id === productId);
    if (!product) return;
    this.serials.selectProduct(product);
    this.serials.load(product.id);
  }

  toggleSerialization(active: boolean): void {
    this.serials.toggleSerialization(active);
  }

  openNewSerial(): void {
    this.editingSerial.set(null);
    this.serialMode.set('create');
    this.serialOpen.set(true);
  }

  openEditSerial(unit: CompanySerialUnit): void {
    this.editingSerial.set(unit);
    this.serialMode.set('edit');
    this.serialOpen.set(true);
  }

  onSerialSubmit(form: CompanySerialUnitFormValue): void {
    const editing = this.editingSerial();
    if (editing) {
      this.serials.update({ id: editing.id, form });
      return;
    }
    this.serials.create(form);
  }

  selectImageProduct(productId: string): void {
    const product = this.products.products().find((item: CatalogProduct) => item.id === productId);
    if (product) this.images.selectProduct(product);
  }

  uploadImage(file: File): void {
    this.images.upload(file);
  }

  deleteImage(image: { id: string }): void {
    this.images.remove(image.id);
  }

  openNewLocation(): void {
    this.editingLocation.set(null);
    this.locationMode.set('create');
    this.locationOpen.set(true);
  }

  openEditLocation(location: CompanyLocation): void {
    this.editingLocation.set(location);
    this.locationMode.set('edit');
    this.locationOpen.set(true);
  }

  onLocationSubmit(form: CompanyLocationFormValue): void {
    const editing = this.editingLocation();
    if (editing) {
      this.locations.update({ id: editing.id, form });
      return;
    }
    this.locations.create(form);
  }

  selectLocation(location: CompanyLocation): void {
    this.locations.selectLocation(location.id);
    this.locations.loadStock(location.id);
  }

  setLocationStock(event: { itemId: string; stock: number }): void {
    this.locations.setStock(event);
  }

  transferStock(form: CompanyTransferFormValue): void {
    this.locations.transfer(form);
  }

  setTab(tab: CompanyCatalogTab): void {
    this.activeTab.set(tab);
    this.cancelDelete();
    if (tab === 'servicios') {
      this.services.load();
      return;
    }
    this.products.setOnlyRawMaterial(tab === 'materia-prima');
    this.products.setPage(1);
  }

  isStatusActive(filter: CompanyCatalogStatusFilter): boolean {
    return this.activeTab() === 'servicios'
      ? this.services.status() === this.toServiceStatus(filter)
      : this.products.status() === filter;
  }

  setStatusFilter(filter: CompanyCatalogStatusFilter): void {
    if (this.activeTab() === 'servicios') {
      this.services.setStatus(this.toServiceStatus(filter));
      return;
    }
    this.products.setStatus(filter);
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (this.activeTab() === 'servicios') this.services.setSearch(value);
    else this.products.setQuery(value);
  }

  onBrandFilter(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (this.activeTab() === 'servicios') this.services.setBrand(value);
    else this.products.setBrand(value);
  }

  onSortChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as CompanyCatalogSort;
    if (this.activeTab() === 'servicios') this.services.setSort(value);
    else this.products.setSort(value);
  }

  refresh(): void {
    if (this.activeTab() === 'servicios') {
      this.services.load();
      return;
    }
    this.products.load();
  }

  clearFilters(): void {
    if (this.activeTab() === 'servicios') this.services.clearFilters();
    else this.products.clearFilters();
  }

  openNew(): void {
    this.modalMode.set('create');
    this.modalType.set(this.activeTab() === 'servicios' ? 'servicio' : 'producto');
    this.editingRow.set(null);
    this.modalError.set(null);
    this.products.clearError();
    this.services.clearError();
    this.modalOpen.set(true);
  }

  openEdit(row: CompanyCatalogRow): void {
    this.modalMode.set('edit');
    this.modalType.set(row.kind);
    this.editingRow.set(row);
    this.modalError.set(null);
    this.products.clearError();
    this.services.clearError();
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.activeSaving()) return;
    this.modalOpen.set(false);
    this.editingRow.set(null);
    this.modalError.set(null);
  }

  onModalSubmit(form: CompanyCatalogFormValue): void {
    const editing = this.editingRow();
    if (editing) {
      if (editing.kind === 'servicio') {
        this.services.update({ id: editing.id, form });
        return;
      }
      this.products.update({ id: editing.id, data: form });
      return;
    }

    if (form.type === 'servicio') {
      this.services.create(form);
      return;
    }

    this.products.create(form);
  }

  confirmDelete(row: CompanyCatalogRow): void {
    if (row.kind === 'servicio') this.serviceToDelete.set(row);
  }

  cancelDelete(): void {
    this.serviceToDelete.set(null);
  }

  deleteService(): void {
    const row = this.serviceToDelete();
    if (!row) return;
    this.services.remove(row.id);
  }

  openSettings(): void {
    this.operations.clearSettingsError();
    this.operations.loadSettings();
    this.settingsOpen.set(true);
  }

  onSettingsSubmit(form: CompanyInventorySettingsFormValue): void {
    this.operations.saveSettings(form);
  }

  closeSettings(): void {
    if (this.operations.settingsSaving()) return;
    this.settingsOpen.set(false);
  }

  openImport(): void {
    this.operations.clearImport();
    this.importOpen.set(true);
  }

  onImportRows(rows: readonly CompanyProductImportRow[]): void {
    this.operations.importProducts(rows);
  }

  closeImport(): void {
    if (this.operations.importing()) return;
    this.importOpen.set(false);
    this.operations.clearImport();
  }

  openScan(): void {
    this.operations.clearScan();
    this.scanOpen.set(true);
  }

  onScan(code: string): void {
    this.operations.scan(code);
  }

  onScanEdit(result: CompanyScanResult): void {
    this.scanOpen.set(false);
    if (result.kind === 'producto' && result.product) {
      this.openEdit(buildProductRow(result.product));
      return;
    }
    if (result.service) this.openEdit(buildServiceRow(result.service));
  }

  closeScan(): void {
    if (this.operations.scanning()) return;
    this.scanOpen.set(false);
    this.operations.clearScan();
  }

  openNewCombo(): void {
    this.comboMode.set('create');
    this.editingCombo.set(null);
    this.comboError.set(null);
    this.operations.clearCombosError();
    this.comboOpen.set(true);
  }

  openEditCombo(combo: CompanyCombo): void {
    this.comboMode.set('edit');
    this.editingCombo.set(combo);
    this.comboError.set(null);
    this.operations.clearCombosError();
    this.comboOpen.set(true);
  }

  onComboSubmit(form: CompanyComboFormValue): void {
    const editing = this.editingCombo();
    if (editing) {
      this.operations.updateCombo({ id: editing.id, form });
      return;
    }
    this.operations.createCombo(form);
  }

  closeCombo(): void {
    if (this.operations.combosSaving()) return;
    this.comboOpen.set(false);
    this.editingCombo.set(null);
  }

  confirmDeleteCombo(combo: CompanyCombo): void {
    this.comboToDelete.set(combo);
  }

  cancelDeleteCombo(): void {
    this.comboToDelete.set(null);
  }

  deleteCombo(): void {
    const combo = this.comboToDelete();
    if (combo) this.operations.removeCombo(combo.id);
  }

  openNewPromotion(): void {
    this.promotionMode.set('create');
    this.editingPromotion.set(null);
    this.promotionError.set(null);
    this.operations.clearPromotionsError();
    this.promotionOpen.set(true);
  }

  openEditPromotion(promotion: CompanyPromotion): void {
    this.promotionMode.set('edit');
    this.editingPromotion.set(promotion);
    this.promotionError.set(null);
    this.operations.clearPromotionsError();
    this.promotionOpen.set(true);
  }

  onPromotionSubmit(form: CompanyPromotionFormValue): void {
    const editing = this.editingPromotion();
    if (editing) {
      this.operations.updatePromotion({ id: editing.id, form });
      return;
    }
    this.operations.createPromotion(form);
  }

  closePromotion(): void {
    if (this.operations.promotionsSaving()) return;
    this.promotionOpen.set(false);
    this.editingPromotion.set(null);
  }

  confirmDeletePromotion(promotion: CompanyPromotion): void {
    this.promotionToDelete.set(promotion);
  }

  cancelDeletePromotion(): void {
    this.promotionToDelete.set(null);
  }

  deletePromotion(): void {
    const promotion = this.promotionToDelete();
    if (promotion) this.operations.removePromotion(promotion.id);
  }

  openMovement(type: CompanyInventoryMovementType = 'entrada'): void {
    this.movementInitialType.set(type);
    this.operations.clearMovementsError();
    this.movementOpen.set(true);
  }

  onMovementSubmit(form: CompanyInventoryMovementFormValue): void {
    this.operations.createMovement(form);
  }

  closeMovement(): void {
    if (this.operations.movementsSaving()) return;
    this.movementOpen.set(false);
  }

  downloadTemplate(): void {
    this.downloadCsv(this.products.templateCsv(), 'plantilla-productos.csv');
  }

  exportInventory(): void {
    this.downloadCsv(
      this.activeTab() === 'servicios'
        ? this.services.inventoryCsv()
        : this.products.inventoryCsv(),
      'inventario.csv',
    );
  }

  activeRows(): readonly CompanyCatalogRow[] {
    return this.activeTab() === 'servicios' ? this.services.pagedRows() : this.products.pagedRows();
  }

  activeFilteredCount(): number {
    return this.activeTab() === 'servicios'
      ? this.services.filteredCount()
      : this.products.filteredCount();
  }

  activePage(): number {
    return this.activeTab() === 'servicios'
      ? this.services.currentPage()
      : this.products.currentPage();
  }

  activePages(): number {
    return this.activeTab() === 'servicios' ? this.services.pageCount() : this.products.pageCount();
  }

  activeIsFirstPage(): boolean {
    return this.activeTab() === 'servicios'
      ? this.services.isFirstPage()
      : this.products.isFirstPage();
  }

  activeIsLastPage(): boolean {
    return this.activeTab() === 'servicios'
      ? this.services.isLastPage()
      : this.products.isLastPage();
  }

  activeLoading(): boolean {
    return this.activeTab() === 'servicios' ? this.services.loading() : this.products.loading();
  }

  activeSaving(): boolean {
    return this.activeTab() === 'servicios' ? this.services.saving() : this.products.saving();
  }

  activeError(): string | null {
    return this.activeTab() === 'servicios' ? this.services.error() : this.products.error();
  }

  activeSearch(): string {
    return this.activeTab() === 'servicios' ? this.services.search() : this.products.query();
  }

  activeBrand(): string {
    return this.activeTab() === 'servicios' ? this.services.brand() : this.products.brand();
  }

  activeSort(): CompanyCatalogSort {
    return this.activeTab() === 'servicios' ? this.services.sort() : this.products.sort();
  }

  activeBrands(): readonly string[] {
    return this.activeTab() === 'servicios' ? this.services.brands() : this.products.brands();
  }

  allBrands(): readonly string[] {
    return Array.from(new Set([...this.products.brands(), ...this.services.brands()])).sort(
      (a, b) => a.localeCompare(b, 'es'),
    );
  }

  activeEmptyTitle(): string {
    if (this.activeTab() === 'servicios') return 'Aún no hay servicios';
    if (this.activeTab() === 'materia-prima') return 'Sin materia prima aún';
    return 'Sin productos aún';
  }

  activeEmptyDescription(): string {
    if (this.activeTab() === 'servicios') return 'Agrega tu primer servicio para comenzar.';
    if (this.activeTab() === 'materia-prima') {
      return 'Marca un producto como materia prima para verlo aquí.';
    }
    return 'Agrega tu primer producto para comenzar.';
  }

  previousPage(): void {
    if (this.activeTab() === 'servicios') this.services.previousPage();
    else this.products.previousPage();
  }

  nextPage(): void {
    if (this.activeTab() === 'servicios') this.services.nextPage();
    else this.products.nextPage();
  }

  private toServiceStatus(filter: CompanyCatalogStatusFilter): 'activo' | 'inactivo' | null {
    if (filter === 'activos') return 'activo';
    if (filter === 'inactivos') return 'inactivo';
    return null;
  }

  private downloadCsv(content: string, filename: string): void {
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  onDeleteConfirmed(kind: 'service' | 'combo' | 'promotion'): void {
    if (kind === 'service') this.deleteService();
    else if (kind === 'combo') this.deleteCombo();
    else this.deletePromotion();
  }

  onDeleteCancelled(kind: 'service' | 'combo' | 'promotion'): void {
    if (kind === 'service') this.cancelDelete();
    else if (kind === 'combo') this.cancelDeleteCombo();
    else this.cancelDeletePromotion();
  }
}
