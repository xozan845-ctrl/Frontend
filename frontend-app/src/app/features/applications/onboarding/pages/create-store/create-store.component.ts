import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { NgClass, NgOptimizedImage } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../../auth/public-api';
import { StoreWizardStore } from '../../state/store-wizard/store-wizard.store';
import {
  CatalogProductOption,
  CreateStoreProductDraft,
  OfferDraft,
  WIZARD_STEPS,
} from '../../models/store-wizard.model';
import { CreateStoreStepperComponent } from '../../components/create-store-stepper/create-store-stepper.component';
import { CreateStoreProductModalComponent } from '../../components/create-store-product-modal/create-store-product-modal.component';
import { EmptyStateComponent } from '@shared/ui/empty-state/empty-state.component';
import { SkeletonLoaderComponent } from '@shared/ui/skeleton/skeleton-loader.component';
import { ImageDropzoneComponent } from '@shared/ui/image-dropzone/image-dropzone.component';
import { MediaBackgroundComponent } from '@shared/ui/media-background/media-background.component';
import { QUANTUM_ONBOARDING_BACKGROUND } from '@shared/ui/media-background/quantum-access-background.config';
import { injectSeoPage } from '@core/services/seo/seo.service';
import { minimumResalePrice } from '@core/models/resale-pricing';
import type { ProductRow } from './create-store.types';

const MIN_INITIAL_PRODUCTS = 5;

/**
 * Asistente para crear una empresa y su primera tienda, en 4 pasos: cuenta →
 * negocio → productos → listo (R-AR-12). Contenedor: orquesta el `StoreWizardStore` y el
 * `AuthStore`; el indicador de pasos es presentacional (R-SO-8).
 */
@Component({
  selector: 'app-create-store',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CreateStoreStepperComponent,
    CreateStoreProductModalComponent,
    EmptyStateComponent,
    SkeletonLoaderComponent,
    ImageDropzoneComponent,
    MediaBackgroundComponent,
    NgClass,
    NgOptimizedImage,
  ],
  templateUrl: './create-store.component.html',
  styleUrl: './create-store.component.css',
})
export default class CreateStoreComponent {
  readonly accessBackground = QUANTUM_ONBOARDING_BACKGROUND;
  /** Ventajas mostradas en el rail para equilibrar el bloque en escritorio. */
  readonly railPerks = [
    { icon: 'fa-bolt', text: 'Publica tu tienda en minutos.' },
    { icon: 'fa-shield-halved', text: 'Cuenta gratuita para administrar tu empresa.' },
    { icon: 'fa-boxes-stacked', text: 'Agrega productos ahora o más tarde.' },
  ] as const;
  private readonly fb = inject(FormBuilder);
  readonly wizard = inject(StoreWizardStore);
  readonly authStore = inject(AuthStore);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cleanup = this.destroyRef.onDestroy(() => this.clearCompanyLogoPreview());
  readonly companyLogoPreview = signal<string | null>(null);
  private companyLogoFile: File | null = null;
  private readonly router = inject(Router);
  /** URL actual para volver tras verificar el correo e iniciar sesión. */
  readonly currentUrl = this.router.url;
  private readonly route = inject(ActivatedRoute);
  private readonly preferredVertical =
    this.route.snapshot.queryParamMap.get('vertical')?.trim().toLowerCase() ?? '';
  private readonly preferredPack =
    this.route.snapshot.queryParamMap.get('pack')?.trim().toLowerCase() ?? '';
  private readonly seoService = injectSeoPage(
    'Crear empresa',
    'Crea tu empresa y su primera tienda: configura el negocio y publica tus productos.',
  );

  readonly steps = WIZARD_STEPS;
  readonly step = this.wizard.step;
  readonly showPassword = signal(false);

  /** Sesión actual: de vendedor/empresario (puede crear tienda) o de comprador (no). */
  readonly isSeller = this.authStore.isSeller;
  readonly isBuyer = computed(() => this.authStore.isAuthenticated() && !this.isSeller());
  readonly isCompanyOwner = this.authStore.isCompanyOwner;
  readonly minimumProducts = MIN_INITIAL_PRODUCTS;
  /** El JWT ya trae la empresa activa; si no, el onboarding la crea antes de la tienda. */
  readonly hasCompany = computed(() => !!this.authStore.user()?.tenantId);
  readonly needsCompany = computed(
    () => this.isSeller() && this.authStore.isAuthenticated() && !this.hasCompany(),
  );
  /** Cuenta creada pero pendiente de verificar el correo (sin token). */
  readonly verificationPending = computed(
    () => this.isSeller() && !this.authStore.isAuthenticated(),
  );

  // Paso 1 — cuenta de empresario
  readonly accountForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  // Paso 2 — empresa (vertical → pack → región) y datos de la tienda
  readonly storeForm = this.fb.nonNullable.group({
    companyName: ['', [Validators.maxLength(160)]],
    businessName: ['', [Validators.maxLength(120)]],
    verticalId: [''],
    /** `${pack.code}|${pack.version}` para distinguir versiones del mismo código. */
    packKey: [''],
    region: [''],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: [''],
  });

  /** Empresa y negocio son obligatorios solo cuando el alta crea la empresa. */
  private readonly syncCompanyValidators = effect(() => {
    const required = this.needsCompany();
    this.storeForm.controls.companyName.setValidators(
      required
        ? [Validators.required, Validators.minLength(2), Validators.maxLength(160)]
        : [Validators.maxLength(160)],
    );
    this.storeForm.controls.companyName.updateValueAndValidity({ emitEvent: false });
    this.storeForm.controls.businessName.setValidators(
      required
        ? [Validators.required, Validators.minLength(2), Validators.maxLength(120)]
        : [Validators.maxLength(120)],
    );
    this.storeForm.controls.businessName.updateValueAndValidity({ emitEvent: false });
  });

  /** Carga el catálogo de verticales una vez, cuando el alta requiere empresa. */
  private setupCatalogRequested = false;
  private readonly loadSetupCatalog = effect(() => {
    if (!this.needsCompany() || this.setupCatalogRequested) return;
    this.setupCatalogRequested = true;
    this.wizard.loadVerticals();
  });

  /** Aplica la vertical que llega desde la landing (`?vertical=`). */
  private readonly syncPreferredVertical = effect(() => {
    const verticals = this.wizard.verticals();
    if (!this.needsCompany() || !this.preferredVertical) return;
    if (this.storeForm.controls.verticalId.value) return;
    const preferred = verticals.find((vertical) => vertical.code === this.preferredVertical);
    if (!preferred) return;
    this.storeForm.controls.verticalId.setValue(preferred.code, { emitEvent: false });
    this.wizard.loadPacks(preferred.code);
  });

  /** Al cambiar de vertical se recargan sus packs y se limpia la región. */
  onVerticalChange(): void {
    const verticalId = this.storeForm.controls.verticalId.value;
    this.storeForm.controls.packKey.setValue('');
    this.storeForm.controls.region.setValue('');
    if (verticalId) this.wizard.loadPacks(verticalId);
  }

  /** Al cambiar de pack se recargan sus regiones tributarias admitidas. */
  onPackChange(): void {
    const packKey = this.storeForm.controls.packKey.value;
    this.storeForm.controls.region.setValue('');
    const pack = this.wizard.packs().find((item) => `${item.code}|${item.version}` === packKey);
    if (pack) this.wizard.loadRegions(pack);
  }

  /** Autoselecciona el primer pack especializado para reducir fricción. */
  private readonly syncFirstPack = effect(() => {
    const packs = this.wizard.availablePacks();
    if (!packs.length || this.storeForm.controls.packKey.value) return;
    const specialized = packs
      .filter((pack) => Boolean(pack.config['segmento']))
      .sort((a, b) => a.code.localeCompare(b.code));
    const preferred =
      packs.find((pack) => pack.code === this.preferredPack) ?? specialized[0] ?? packs[0];
    this.storeForm.controls.packKey.setValue(`${preferred.code}|${preferred.version}`, {
      emitEvent: false,
    });
    this.wizard.loadRegions(preferred);
  });

  /** Autoselecciona la región predeterminada del pack. */
  private readonly syncFirstRegion = effect(() => {
    const regions = this.wizard.regions();
    if (!regions.length || this.storeForm.controls.region.value) return;
    const preferred = regions.find((region) => region.isDefault) ?? regions[0];
    this.storeForm.controls.region.setValue(preferred.code, { emitEvent: false });
  });

  // Paso 3 — productos a ofertar (precio de reventa por producto)
  readonly productRows = this.fb.array<ProductRow>([]);
  /** Productos iniciales creados por el empresario; se capturan uno a uno. */
  readonly products = signal<CreateStoreProductDraft[]>([]);
  readonly productModalOpen = signal(false);
  readonly editingProductIndex = signal<number | null>(null);
  readonly editingProduct = computed(() => {
    const index = this.editingProductIndex();
    return index === null ? null : (this.products()[index] ?? null);
  });
  readonly newProductCount = computed(() => this.products().length);
  readonly hasMinimumNewProducts = computed(() => this.newProductCount() >= this.minimumProducts);
  readonly remainingNewProducts = computed(() =>
    Math.max(this.minimumProducts - this.newProductCount(), 0),
  );
  readonly addProductLabel = computed(() =>
    this.newProductCount() === 0 ? 'Agregar producto' : 'Agregar más',
  );
  /** Señal de apoyo para derivar `hasSelection` de un `FormArray` (R-PF-4/R-ST-3). */
  private readonly selectionRevision = signal(0);
  readonly selectedProductCount = computed(() => {
    this.selectionRevision();
    return this.productRows.controls.filter((row) => row.controls.selected.value).length;
  });
  readonly hasMinimumProducts = computed(() => this.selectedProductCount() >= this.minimumProducts);
  readonly hasSelection = computed(() => {
    return this.selectedProductCount() > 0;
  });

  /** Con sesión de vendedor, avanza automáticamente del paso de cuenta. */
  private readonly syncSellerStep = effect(() => {
    this.wizard.startForSeller(this.isSeller() && this.authStore.isAuthenticated());
  });

  /** Prepara el formulario de productos cuando llega el catálogo (estado de UI). */
  private readonly prepareProductRows = effect(() => {
    if (this.isCompanyOwner()) return;
    const catalog = this.wizard.catalog();
    if (this.wizard.step() === 3 && catalog.length > 0 && this.productRows.length === 0) {
      this.buildProductRows(catalog);
    }
  });

  private redirectedToWorkspace = false;
  /** Al completar el onboarding, el propietario continúa trabajando en su workspace. */
  private readonly redirectCompanyOwner = effect(() => {
    const completed = this.wizard.step() === 4 && !!this.wizard.store();
    if (!completed || !this.isCompanyOwner() || this.redirectedToWorkspace) return;

    this.redirectedToWorkspace = true;
    void this.router.navigateByUrl('/app/empresa/inicio');
  });

  // ── Paso 1: cuenta ─────────────────────────────────────────────────────────
  register(): void {
    if (this.accountForm.invalid || this.authStore.loading()) {
      this.accountForm.markAllAsTouched();
      return;
    }
    const { name, email, password } = this.accountForm.getRawValue();
    this.authStore.register({ name, email, password, role: 'seller' });
  }

  logout(): void {
    this.authStore.clearSession();
  }

  // ── Paso 2: empresa y tienda ───────────────────────────────────────────────
  createStore(): void {
    if (this.storeForm.invalid || this.wizard.loading()) {
      this.storeForm.markAllAsTouched();
      return;
    }

    const { name, description, companyName, businessName, verticalId, packKey, region } =
      this.storeForm.getRawValue();

    if (
      this.needsCompany() &&
      (!companyName.trim() || !businessName.trim() || !verticalId || !packKey || !region)
    ) {
      this.storeForm.markAllAsTouched();
      return;
    }

    const [packCode, packVersion] = packKey.split('|');
    const company = this.needsCompany()
      ? {
          name: companyName.trim() || name,
          ...(businessName.trim() ? { businessName: businessName.trim() } : {}),
          verticalId,
          packCode,
          packVersion: Number(packVersion) || 1,
          region,
          // Legacy: el backend v2 deriva el modelo del pack. Se mantiene para
          // despliegues que aún lean `tipo_empresa`/`modalidad_logistica`.
          logisticsMode: 'plataforma' as const,
          type: verticalId === 'flota' ? ('logistica' as const) : ('comercial' as const),
          ...(this.companyLogoFile ? { logoFile: this.companyLogoFile } : {}),
        }
      : undefined;
    this.wizard.createStore({
      name,
      description,
      ...(company ? { company } : {}),
      loadCatalog: !this.isCompanyOwner(),
    });
  }

  onCompanyLogoSelected(file: File): void {
    this.clearCompanyLogoPreview();
    this.companyLogoFile = file;
    this.companyLogoPreview.set(this.objectUrl(file));
  }

  onCompanyLogoRemoved(): void {
    this.companyLogoFile = null;
    this.clearCompanyLogoPreview();
  }

  // ── Paso 3: productos ──────────────────────────────────────────────────────
  minimumSalePrice(basePrice: number): number {
    return minimumResalePrice(basePrice);
  }

  private buildProductRows(catalog: CatalogProductOption[]): void {
    for (const option of catalog) {
      const minimumPrice = minimumResalePrice(option.basePrice);
      this.productRows.push(
        this.fb.group({
          productId: this.fb.nonNullable.control(option.id, Validators.required),
          selected: this.fb.nonNullable.control(false),
          salePrice: this.fb.nonNullable.control(minimumPrice, [Validators.min(minimumPrice)]),
        }),
      );
    }
  }

  toggleRow(index: number): void {
    const row = this.productRows.at(index);
    row.controls.selected.setValue(!row.controls.selected.value);
    this.selectionRevision.update((v) => v + 1);
  }

  /** Reintenta cargar el catálogo tras un error (R-UX-1); flecha para el `input` de `EmptyState`. */
  readonly retryCatalog = (): void => {
    this.wizard.loadCatalog();
  };

  private objectUrl(file: File): string | null {
    try {
      return typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(file)
        : null;
    } catch {
      return null;
    }
  }

  private clearCompanyLogoPreview(): void {
    const url = this.companyLogoPreview();
    try {
      if (url && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    } catch {
      // La vista previa es opcional; no debe romper el alta.
    }
    this.companyLogoPreview.set(null);
  }

  openProductModal(index: number | null = null): void {
    this.editingProductIndex.set(index);
    this.productModalOpen.set(true);
  }

  closeProductModal(): void {
    this.productModalOpen.set(false);
    this.editingProductIndex.set(null);
  }

  saveProduct(product: CreateStoreProductDraft): void {
    const index = this.editingProductIndex();
    this.products.update((products) =>
      index === null
        ? [...products, product]
        : products.map((item, i) => (i === index ? product : item)),
    );
    this.closeProductModal();
  }

  removeProduct(index: number): void {
    this.products.update((products) => products.filter((_, i) => i !== index));
  }

  publish(): void {
    if (this.isCompanyOwner()) {
      if (!this.hasMinimumNewProducts()) return;
      this.wizard.createAndPublishProducts(this.products());
      return;
    }

    if (!this.hasMinimumProducts()) return;

    const offers: OfferDraft[] = this.productRows.controls
      .filter((row) => row.controls.selected.value && row.controls.salePrice.valid)
      .map((row) => ({
        productId: row.controls.productId.value,
        salePrice: row.controls.salePrice.value,
      }));

    this.wizard.publishOffers(offers);
  }

  skipProducts(): void {
    this.wizard.publishOffers([]);
  }

  // ── Paso 4: listo ──────────────────────────────────────────────────────────
  goToStore(): void {
    const store = this.wizard.store();
    if (store) this.router.navigate(['/tienda', store.id, 'shop']);
  }

  goToWorkspace(): void {
    void this.router.navigateByUrl('/app/empresa/inicio');
  }

  // ── Utilidades de plantilla ────────────────────────────────────────────────
  invalid(form: FormGroup, field: string): boolean {
    const control = form.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }
}
