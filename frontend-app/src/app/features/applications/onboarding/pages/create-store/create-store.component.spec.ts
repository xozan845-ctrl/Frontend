import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import CreateStoreComponent from './create-store.component';
import { StoreWizardStore } from '../../state/store-wizard/store-wizard.store';
import { STORE_REPOSITORY, StoreRepository } from '../../repositories/store.repository';
import { CATALOG_REPOSITORY, CatalogRepository } from '../../repositories/catalog.repository';
import { COMPANY_REPOSITORY, CompanyRepository } from '../../../company/public-api';
import { CatalogProductOption } from '../../models/store-wizard.model';
import { AuthStore } from '../../../auth/public-api';
import { CATALOG_PRODUCT_REPOSITORY } from '@domains/catalog/public-api';
import { STORAGE_REPOSITORY } from '../../../storage/public-api';
import { NotificationService } from '@core/services/notification/notification.service';
import { SeoService } from '@core/services/seo/seo.service';
import type { User } from '../../../auth/public-api';
import { VERTICAL_PACK_REPOSITORY } from '@domains/capabilities/public-api';

const createdStore = { id: 't-1', vendorId: 'v-1', name: 'Mi Tienda', description: '' };

describe('CreateStoreComponent', () => {
  let repo: StoreRepository;
  let catalogRepo: CatalogRepository;
  let companyRepo: CompanyRepository;
  const storageRepo = {
    requestUpload: vi.fn(() =>
      of({
        objectId: 'o-1',
        bucket: 'bucket',
        key: 'logo.png',
        uploadUrl: 'https://upload.test/logo.png',
        method: 'PUT',
        headers: {},
        expiresAt: '',
        maxBytes: 0,
      }),
    ),
    uploadToUrl: vi.fn(() => of(undefined)),
    confirm: vi.fn(() =>
      of({
        id: 'o-1',
        bucket: 'bucket',
        key: 'logo.png',
        name: 'logo.png',
        contentType: 'image/png',
        folder: 'empresas',
        isPublic: true,
        description: '',
        tags: {},
        sizeBytes: 4,
        status: 'activo' as const,
        uploadedBy: null,
        createdAt: '',
        confirmedAt: '',
        deletedAt: null,
      }),
    ),
  };
  const catalogProductRepo = {
    create: vi.fn((data: { sku: string; name: string }) =>
      of({ id: `created-${data.sku}`, name: data.name }),
    ),
  };
  const verticalPackRepo = {
    listVerticals: vi.fn(() =>
      of([
        { code: 'retail', name: 'Retail', operationModel: 'comercio', active: true },
        { code: 'belleza', name: 'Belleza', operationModel: 'servicios_agendados', active: true },
      ]),
    ),
    listPacks: vi.fn(() =>
      of([
        {
          code: 'pack_retail',
          version: 1,
          verticalCode: 'retail',
          name: 'Retail',
          description: '',
          config: {},
          capabilities: [],
          regions: [],
        },
      ]),
    ),
    getPack: vi.fn(() => of(null)),
    listPackRegions: vi.fn(() =>
      of([
        {
          code: 'NI',
          name: 'Nicaragua',
          countryIso: 'NI',
          currency: 'C$',
          currencyIso: 'NIO',
          symbol: 'C$',
          locale: 'es-NI',
          timezone: 'America/Managua',
          vatRate: 0.15,
          irRate: 0.3,
          filingPeriodicity: 'MENSUAL',
          document: {},
          profile: {},
          laws: {},
          isDefault: true,
        },
      ]),
    ),
  };
  let currentUser: User | null;
  let authenticated = true;
  let queryParams: Record<string, string> = {};
  const authStore = {
    user: () => currentUser,
    isAuthenticated: () => authenticated && currentUser !== null,
    isSeller: () => currentUser?.role === 'vendedor' || currentUser?.role === 'empresario',
    isCompanyOwner: () => currentUser?.role === 'empresario',
    loading: () => false,
    error: () => null,
    register: vi.fn(),
    clearSession: vi.fn(),
    refreshTokenOnce: vi.fn().mockResolvedValue(true),
  };
  const notification = { showSuccess: vi.fn(), showError: vi.fn(), showInfo: vi.fn() };
  const seo = { setPage: vi.fn(), reset: vi.fn() };

  const setup = async () => {
    repo = {
      createStore: vi.fn(() => of(createdStore)),
      getMyStore: vi.fn(() => of(null)),
      publishOffer: vi.fn(() => of(undefined)),
      updateLogo: vi.fn(),
    };
    catalogRepo = {
      listCatalog: vi.fn(() => of([{ id: 'p-1', name: 'Teclado', sku: 'SKU-1', basePrice: 100 }])),
    };
    companyRepo = {
      create: vi.fn(() =>
        of({
          id: 'c-1',
          name: 'Mi Empresa',
          logisticsMode: 'plataforma' as const,
          type: 'comercial' as const,
          status: 'activa',
          createdBy: 'u-1',
          createdAt: '2026-10-21T00:00:00.000Z',
        }),
      ),
      getById: vi.fn(),
      updateProfile: vi.fn(),
      updateSlug: vi.fn(),
      updateType: vi.fn(),
      updateLogistics: vi.fn(),
      createSeller: vi.fn(),
      updateSellerAvatar: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [CreateStoreComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: { get: (key: string) => queryParams[key] ?? null } },
          },
        },
        StoreWizardStore,
        { provide: STORE_REPOSITORY, useValue: repo },
        { provide: CATALOG_REPOSITORY, useValue: catalogRepo },
        { provide: COMPANY_REPOSITORY, useValue: companyRepo },
        { provide: STORAGE_REPOSITORY, useValue: storageRepo },
        { provide: CATALOG_PRODUCT_REPOSITORY, useValue: catalogProductRepo },
        { provide: VERTICAL_PACK_REPOSITORY, useValue: verticalPackRepo },
        { provide: AuthStore, useValue: authStore },
        { provide: NotificationService, useValue: notification },
        { provide: SeoService, useValue: seo },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CreateStoreComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    currentUser = null;
    authenticated = true;
    queryParams = {};
    TestBed.resetTestingModule();
  });

  it('debe mostrar el fondo de acceso en video, silenciado y en bucle', async () => {
    const fixture = await setup();
    const host = fixture.nativeElement as HTMLElement;
    const video = host.querySelector<HTMLVideoElement>(
      '[data-testid="create-store-background-video"]',
    )!;

    expect(video).not.toBeNull();
    expect(video.querySelector('source')?.getAttribute('src')).toBe(
      '/videos/quantum-background.mp4',
    );
    expect(video.autoplay).toBe(true);
    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.classList.contains('media-background__media--contain')).toBe(true);
  });

  it('debe pedir verificar el correo cuando el registro no devuelve token', async () => {
    currentUser = { id: 1, email: 'a@a.com', name: 'Ana', role: 'empresario' };
    authenticated = false;
    const fixture = await setup();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="verification-pending"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="company-setup"]')).toBeNull();
    expect(fixture.componentInstance.step()).toBe(1);
  });

  it('debe preseleccionar la vertical y el pack de la landing', async () => {
    currentUser = { id: 1, email: 'a@a.com', name: 'Ana', role: 'empresario' };
    queryParams = { vertical: 'retail', pack: 'pack_retail' };
    const fixture = await setup();
    await fixture.whenStable();

    expect(fixture.componentInstance.storeForm.controls.verticalId.value).toBe('retail');
    expect(fixture.componentInstance.storeForm.controls.packKey.value).toBe('pack_retail|1');
  });

  it('debe preferir un pack especializado cuando la landing no envía pack', async () => {
    currentUser = { id: 1, email: 'a@a.com', name: 'Ana', role: 'empresario' };
    queryParams = { vertical: 'retail' };
    verticalPackRepo.listPacks.mockReturnValueOnce(
      of([
        {
          code: 'pack_retail',
          version: 1,
          verticalCode: 'retail',
          name: 'Retail',
          description: '',
          config: { legacy: true },
          capabilities: [],
          regions: [],
        },
        {
          code: 'pack_retail_restaurante',
          version: 1,
          verticalCode: 'retail',
          name: 'Retail Restaurante',
          description: '',
          config: { segmento: 'restaurante' },
          capabilities: [],
          regions: [],
        },
        {
          code: 'pack_retail_ecommerce',
          version: 1,
          verticalCode: 'retail',
          name: 'Retail Ecommerce',
          description: '',
          config: { segmento: 'ecommerce' },
          capabilities: [],
          regions: [],
        },
      ]),
    );
    const fixture = await setup();
    await fixture.whenStable();

    expect(fixture.componentInstance.storeForm.controls.packKey.value).toBe(
      'pack_retail_ecommerce|1',
    );
    expect(
      fixture.componentInstance.wizard.availablePacks().map((pack) => pack.code),
    ).not.toContain('pack_retail');
  });

  it('debe registrar la cuenta como vendedor con datos válidos', async () => {
    const fixture = await setup();
    fixture.componentInstance.accountForm.setValue({
      name: 'Ana Pérez',
      email: 'ana@tienda.test',
      password: 'secreto123',
    });

    fixture.componentInstance.register();

    expect(authStore.register).toHaveBeenCalledWith({
      name: 'Ana Pérez',
      email: 'ana@tienda.test',
      password: 'secreto123',
      role: 'seller',
    });
  });

  it('no debe registrar con el formulario inválido', async () => {
    const fixture = await setup();
    fixture.componentInstance.accountForm.setValue({ name: '', email: 'x', password: '123' });

    fixture.componentInstance.register();

    expect(authStore.register).not.toHaveBeenCalled();
  });

  it('debe detectar una cuenta de comprador (no puede crear tienda)', async () => {
    currentUser = { id: 1, email: 'a@a.com', name: 'Ana', role: 'comprador' };
    const fixture = await setup();

    expect(fixture.componentInstance.isBuyer()).toBe(true);
    expect(fixture.componentInstance.isSeller()).toBe(false);
  });

  it('debe detectar una cuenta de empresario como vendedor (ADR-26)', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario' };
    const fixture = await setup();

    expect(fixture.componentInstance.isSeller()).toBe(true);
    expect(fixture.componentInstance.isBuyer()).toBe(false);
  });

  it('debe crear la empresa y la tienda cuando el empresario no tiene tenant', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario' };
    const fixture = await setup();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(2));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="company-setup"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="business-setup"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="store-setup"]')).not.toBeNull();

    fixture.componentInstance.storeForm.setValue({
      companyName: 'Mi Empresa',
      businessName: 'Mi Negocio',
      verticalId: 'retail',
      packKey: 'pack_retail|1',
      region: 'NI',
      name: 'Mi Tienda',
      description: 'Demo',
    });
    fixture.componentInstance.createStore();

    await vi.waitFor(() => expect(fixture.componentInstance.wizard.store()).toEqual(createdStore));
    expect(companyRepo.create).toHaveBeenCalledWith({
      name: 'Mi Empresa',
      businessName: 'Mi Negocio',
      verticalId: 'retail',
      packCode: 'pack_retail',
      packVersion: 1,
      region: 'NI',
      logisticsMode: 'plataforma',
      type: 'comercial',
    });
    expect(repo.createStore).toHaveBeenCalledWith({
      name: 'Mi Tienda',
      description: 'Demo',
    });
    expect(fixture.componentInstance.wizard.step()).toBe(3);
  });

  it('debe mostrar el dropzone y subir el logo de la empresa al crearla', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario' };
    const fixture = await setup();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(2));
    fixture.detectChanges();

    const dropzone = fixture.nativeElement.querySelector(
      '[data-testid="company-setup"] [data-testid="image-dropzone"]',
    );
    expect(dropzone).not.toBeNull();

    const file = new File(['logo'], 'logo.png', { type: 'image/png' });
    fixture.componentInstance.onCompanyLogoSelected(file);
    fixture.componentInstance.storeForm.setValue({
      companyName: 'Mi Empresa',
      businessName: 'Mi Negocio',
      verticalId: 'retail',
      packKey: 'pack_retail|1',
      region: 'NI',
      name: 'Mi Tienda',
      description: 'Demo',
    });
    fixture.componentInstance.createStore();

    await vi.waitFor(() => expect(fixture.componentInstance.wizard.store()).toEqual(createdStore));
    expect(storageRepo.requestUpload).toHaveBeenCalledWith({
      name: 'logo.png',
      contentType: 'image/png',
      sizeBytes: file.size,
      folder: 'empresas',
      isPublic: true,
      description: 'Logo de la empresa',
    });
  });

  it('debe exigir nombre de empresa y negocio cuando crea la empresa', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario' };
    const fixture = await setup();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(2));

    fixture.componentInstance.storeForm.setValue({
      companyName: '',
      businessName: '',
      verticalId: 'retail',
      packKey: 'pack_retail|1',
      region: 'NI',
      name: 'Mi Tienda',
      description: '',
    });
    fixture.componentInstance.createStore();

    expect(companyRepo.create).not.toHaveBeenCalled();
    expect(fixture.componentInstance.storeForm.controls.companyName.invalid).toBe(true);
    expect(fixture.componentInstance.storeForm.controls.businessName.invalid).toBe(true);
  });

  it('no debe crear la tienda si el formulario es inválido', async () => {
    const fixture = await setup();

    fixture.componentInstance.createStore();

    expect(repo.createStore).not.toHaveBeenCalled();
  });

  // regression: 71 — al crear la tienda se entra al paso 3 y se carga el catálogo.
  it('debe cargar el catálogo cuando crea la tienda y avanza al paso de productos', async () => {
    const fixture = await setup();
    fixture.componentInstance.storeForm.setValue({
      companyName: '',
      businessName: '',
      verticalId: 'retail',
      packKey: 'pack_retail|1',
      region: 'NI',
      name: 'Mi Tienda',
      description: 'Demo',
    });

    fixture.componentInstance.createStore();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(3));

    expect(repo.createStore).toHaveBeenCalledWith({ name: 'Mi Tienda', description: 'Demo' });
    expect(catalogRepo.listCatalog).toHaveBeenCalled();
  });

  it('debe mostrar la pantalla final de tienda lista con su acción principal', async () => {
    const fixture = await setup();
    fixture.componentInstance.wizard.createStore({ name: 'Mi Tienda', description: '' });
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.store()).toEqual(createdStore));
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.componentInstance.skipProducts();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(4));
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('¡Tu tienda está lista!');
    expect(host.querySelector('.tw-ready')).not.toBeNull();
    expect(host.querySelector('.tw-ready-action')).not.toBeNull();
  });

  it('debe mostrar el estado de carga del catálogo mientras se cargan los productos', async () => {
    const pending = new Subject<CatalogProductOption[]>();
    const fixture = await setup();
    vi.mocked(catalogRepo.listCatalog).mockReturnValue(pending);
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.detectChanges();

    const loading = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-testid="catalog-loading"]',
    );
    expect(loading).not.toBeNull();
    expect(loading?.getAttribute('role')).toBe('status');

    pending.next([{ id: 'p-1', name: 'Teclado', sku: 'SKU-1', basePrice: 100 }]);
    pending.complete();
  });

  it('debe navegar a la tienda en el paso final', async () => {
    const fixture = await setup();
    fixture.componentInstance.wizard.createStore({ name: 'Mi Tienda', description: '' });
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.store()).toEqual(createdStore));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance.goToStore();

    expect(navigate).toHaveBeenCalledWith(['/tienda', 't-1', 'shop']);
  });

  it('debe poder omitir la publicación de productos', async () => {
    const fixture = await setup();
    fixture.componentInstance.wizard.goToProductsStep();

    fixture.componentInstance.skipProducts();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(4));

    expect(repo.publishOffer).not.toHaveBeenCalled();
  });

  it('debe exponer hasSelection como derivado al seleccionar un producto', async () => {
    const fixture = await setup();
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.productRows.length).toBe(1));
    expect(fixture.componentInstance.hasSelection()).toBe(false);

    fixture.componentInstance.toggleRow(0);
    fixture.detectChanges();

    expect(fixture.componentInstance.hasSelection()).toBe(true);
  });

  it('exige cinco productos para habilitar la publicación inicial', async () => {
    const catalog = Array.from({ length: 5 }, (_, index) => ({
      id: `p-${index + 1}`,
      name: `Producto ${index + 1}`,
      sku: `SKU-${index + 1}`,
      basePrice: 100,
    }));
    const fixture = await setup();
    vi.mocked(catalogRepo.listCatalog).mockReturnValue(of(catalog));

    fixture.componentInstance.wizard.goToProductsStep();
    await vi.waitFor(() => expect(fixture.componentInstance.productRows.length).toBe(5));
    fixture.detectChanges();

    const publishButton = fixture.nativeElement.querySelector(
      '[data-testid="publish-products"]',
    ) as HTMLButtonElement;
    expect(publishButton.disabled).toBe(true);

    for (let index = 0; index < 5; index += 1) {
      fixture.componentInstance.toggleRow(index);
    }
    fixture.detectChanges();

    expect(fixture.componentInstance.selectedProductCount()).toBe(5);
    expect(fixture.componentInstance.hasMinimumProducts()).toBe(true);
    expect(publishButton.disabled).toBe(false);
  });

  it('permite al empresario crear y publicar cinco productos en el onboarding', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario', tenantId: 'c-1' };
    const fixture = await setup();
    fixture.componentInstance.wizard.createStore({ name: 'Mi Tienda', description: '' });
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.store()).toEqual(createdStore));
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.detectChanges();

    for (let index = 0; index < 5; index += 1) {
      fixture.componentInstance.saveProduct({
        sku: `SKU-${index + 1}`,
        name: `Producto ${index + 1}`,
        description: 'Descripción',
        category: 'General',
        basePrice: '100.00',
        stock: 10,
        salePrice: 115,
      });
    }

    expect(fixture.componentInstance.isCompanyOwner()).toBe(true);
    expect(fixture.componentInstance.hasMinimumNewProducts()).toBe(true);
    fixture.componentInstance.publish();
    await vi.waitFor(() => expect(catalogProductRepo.create).toHaveBeenCalledTimes(5));
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.step()).toBe(4));

    expect(catalogProductRepo.create).toHaveBeenCalledTimes(5);
    expect(repo.publishOffer).toHaveBeenCalledTimes(5);
    expect(fixture.componentInstance.wizard.publishedCount()).toBe(5);
  });

  it('debe mostrar tarjetas y abrir el formulario de producto desde Agregar más', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario', tenantId: 'c-1' };
    const fixture = await setup();
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="new-products-grid"]')).not.toBeNull();
    expect(fixture.componentInstance.addProductLabel()).toBe('Agregar producto');
    (
      fixture.nativeElement.querySelector('[data-testid="add-new-product"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="new-product-modal"]')).not.toBeNull();

    fixture.componentInstance.saveProduct({
      sku: 'SKU-1',
      name: 'Producto 1',
      description: '',
      category: 'General',
      basePrice: '100.00',
      stock: 5,
      salePrice: 115,
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.newProductCount()).toBe(1);
    expect(fixture.componentInstance.addProductLabel()).toBe('Agregar más');
    expect(
      fixture.nativeElement.querySelector('[data-testid="new-product-card-0"]'),
    ).not.toBeNull();
  });

  it('debe editar y quitar una tarjeta de producto', async () => {
    currentUser = { id: 2, email: 'e@e.com', name: 'Eva', role: 'empresario', tenantId: 'c-1' };
    const fixture = await setup();
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.componentInstance.saveProduct({
      sku: 'SKU-1',
      name: 'Producto 1',
      description: '',
      category: 'General',
      basePrice: '100.00',
      stock: 5,
      salePrice: 115,
    });
    fixture.componentInstance.openProductModal(0);
    fixture.componentInstance.saveProduct({
      sku: 'SKU-1',
      name: 'Producto editado',
      description: '',
      category: 'General',
      basePrice: '120.00',
      stock: 8,
      salePrice: 138,
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.products()[0].name).toBe('Producto editado');
    fixture.componentInstance.removeProduct(0);
    fixture.detectChanges();

    expect(fixture.componentInstance.newProductCount()).toBe(0);
  });

  it('redirige al panel cuando un empresario termina el onboarding', async () => {
    currentUser = {
      id: 2,
      email: 'e@e.com',
      name: 'Eva',
      role: 'empresario',
      tenantId: 'c-1',
    };
    const fixture = await setup();
    const router = TestBed.inject(Router);
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.componentInstance.wizard.createStore({ name: 'Mi Tienda', description: '' });
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.store()).toEqual(createdStore));
    fixture.componentInstance.skipProducts();

    await vi.waitFor(() => expect(navigateByUrl).toHaveBeenCalledWith('/app/empresa/inicio'));
  });

  it('debe mostrar el estado de error del catálogo con reintento', async () => {
    const fixture = await setup();
    vi.mocked(catalogRepo.listCatalog).mockReturnValue(throwError(() => new Error('boom')));
    fixture.componentInstance.wizard.goToProductsStep();
    fixture.detectChanges();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.error()).toBe('boom'));
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No pudimos cargar el catálogo',
    );

    vi.mocked(catalogRepo.listCatalog).mockClear();
    fixture.componentInstance.retryCatalog();
    expect(catalogRepo.listCatalog).toHaveBeenCalled();
  });

  it('debe mostrar el error al crear la tienda con reintento', async () => {
    const fixture = await setup();
    vi.mocked(repo.createStore).mockReturnValue(
      throwError(() => new Error('No se pudo crear la tienda.')),
    );
    fixture.componentInstance.wizard.goToStoreStep();
    fixture.componentInstance.storeForm.setValue({
      companyName: '',
      businessName: '',
      verticalId: 'retail',
      packKey: 'pack_retail|1',
      region: 'NI',
      name: 'Mi Tienda',
      description: '',
    });
    fixture.detectChanges();

    fixture.componentInstance.createStore();
    await vi.waitFor(() => expect(fixture.componentInstance.wizard.error()).toBeDefined());
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No se pudo crear la tienda.',
    );
  });

  it('debe restaurar el SEO al destruirse', async () => {
    const fixture = await setup();

    fixture.destroy();

    expect(seo.reset).toHaveBeenCalled();
  });
});
